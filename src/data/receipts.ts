import { Dexie } from 'dexie';
import { formatMrlNo } from '../lib/format';
import { isValidGstNo } from '../lib/gst';
import { materialKey } from '../lib/materialKey';
import { roundQty } from '../lib/money';
import { nextMrlNo } from '../lib/mrlNumber';
import { db, setMeta } from './db';
import { UserError } from './errors';
import type { Item, Material, NewItem, NewReceipt, Receipt, SiteProfile } from './types';

export const MAX_ITEMS = 100;
export const MAX_NUMBER = 1_000_000_000;

const byNewest = (a: Receipt, b: Receipt) =>
  b.receivedDate.localeCompare(a.receivedDate) || b.createdAt.localeCompare(a.createdAt);

export async function listReceipts(siteId?: string): Promise<Receipt[]> {
  const receipts =
    siteId === undefined
      ? await db.receipts.toArray()
      : await db.receipts.where({ siteId }).toArray();
  return receipts.sort(byNewest);
}

export const isUsed = async (siteId: string, mrlNo: string) =>
  (await db.receipts.where({ siteId, mrlKey: mrlNo.toLowerCase() }).count()) > 0;

export async function suggestMrlNo(siteId: string): Promise<string> {
  const latest = await db.receipts
    .where('[siteId+createdAt]')
    .between([siteId, Dexie.minKey], [siteId, Dexie.maxKey])
    .last();
  let next = latest ? nextMrlNo(latest.mrlNo) : '';
  while (next && (await isUsed(siteId, next))) next = nextMrlNo(next);
  return next;
}

export const listMaterialNames = async () =>
  (await db.materials.toArray()).map((material) => material.name).sort();

const isBetween = (value: number, min: number, max: number) => value >= min && value <= max;

function checkItem(item: NewItem, index: number) {
  const field = (name: string) => `items.${index}.${name}`;
  if (!materialKey(item.material)) {
    throw new UserError(`Material ${index + 1} needs a description.`, field('material'));
  }
  if (!item.unit.trim()) throw new UserError(`Material ${index + 1} needs a unit.`, field('unit'));
  const limits = [
    ['billQty', 'bill quantity', 0, MAX_NUMBER],
    ['received', 'received quantity', 0.001, MAX_NUMBER],
    ['rate', 'rate', 0, MAX_NUMBER],
    ['gst', 'GST percentage', 0, 100],
  ] as const;
  for (const [name, label, min, max] of limits) {
    if (!isBetween(item[name], min, max)) {
      throw new UserError(`The ${label} of material ${index + 1} is not valid.`, field(name));
    }
  }
}

export function checkReceipt(input: NewReceipt) {
  const required = [
    ['receivedDate', 'received date'],
    ['billNo', 'bill number'],
    ['poNo', 'purchase order number'],
    ['supplier', 'supplier name'],
  ] as const;
  for (const [name, label] of required) {
    if (!input[name].trim()) throw new UserError(`Enter the ${label}.`, name);
  }
  if (input.registered && !isValidGstNo(input.supplierGst)) {
    throw new UserError(
      'The supplier GST number is not valid. Check each character: the letter O and zero are easy to mix up.',
      'supplierGst',
    );
  }
  if (!isBetween(input.items.length, 1, MAX_ITEMS)) {
    throw new UserError(`Add between 1 and ${MAX_ITEMS} materials.`);
  }
  input.items.forEach(checkItem);
}

export class SameBillError extends UserError {}

const toBillKey = (text: string) => text.toLowerCase().replace(/\s+/g, '');

type BillInput = Pick<Receipt, 'billNo' | 'supplier' | 'supplierGst'>;

export async function findSameBill(
  { billNo, supplier, supplierGst }: BillInput,
  exceptId?: string,
): Promise<string | undefined> {
  const wanted = toBillKey(billNo);
  const name = toBillKey(supplier);
  if (!wanted || !name) return undefined;
  const same = await db.receipts
    .filter(
      (receipt) =>
        receipt.id !== exceptId &&
        !receipt.cancelled &&
        toBillKey(receipt.billNo) === wanted &&
        (toBillKey(receipt.supplier) === name ||
          (supplierGst !== '' && receipt.supplierGst === supplierGst)),
    )
    .first();
  if (!same) return undefined;
  const site = await db.sites.get(same.siteId);
  return `Bill ${same.billNo} from ${same.supplier} is already entered as ${formatMrlNo(same.mrlNo)}${site ? ` at ${site.name}` : ''}.`;
}

export async function checkSameBill(input: NewReceipt, exceptId?: string) {
  const supplierGst = input.registered ? input.supplierGst : '';
  const message = await findSameBill({ ...input, supplierGst }, exceptId);
  if (message) throw new SameBillError(message);
}

export async function buildItems(input: NewReceipt, previous: Item[] = []): Promise<Item[]> {
  const materials = new Map<string, Material>();
  const items: Item[] = [];
  for (const [index, { id, ...item }] of input.items.entries()) {
    const old = previous.find((candidate) => candidate.id === id);
    const key = materialKey(item.material);
    const material = materials.get(key) ??
      (await db.materials.get(key)) ?? {
        key,
        name: item.material.trim().replace(/\s+/g, ' '),
        limits: {},
        limitsAt: '',
      };
    materials.set(key, material);
    const rate = roundQty(item.rate);
    if (items.some((other) => other.material === material.name && other.rate === rate)) {
      throw new UserError(
        `${material.name} is on this slip twice with the same rate. Enter it once with the full quantity.`,
        `items.${index}.material`,
      );
    }
    items.push({
      ...item,
      id: old?.id ?? crypto.randomUUID(),
      material: material.name,
      unit: item.unit.trim(),
      rate,
      billQty: roundQty(item.billQty),
      received: roundQty(item.received),
      gst: input.registered ? roundQty(item.gst) : 0,
      issued: old?.issued ?? 0,
    });
  }
  await db.materials.bulkPut([...materials.values()]);
  return items;
}

export async function saveReceipt(
  profile: SiteProfile,
  input: NewReceipt,
  allowSameBill = false,
): Promise<string> {
  checkReceipt(input);
  const siteId = profile.site.id;
  return db.transaction('rw', db.receipts, db.materials, db.sites, db.meta, async () => {
    const mrlNo = input.mrlNo.trim() || (await suggestMrlNo(siteId));
    if (!mrlNo) throw new UserError('Type the first MRL number of this site.', 'mrlNo');
    if (await isUsed(siteId, mrlNo)) {
      const free = await suggestMrlNo(siteId);
      throw new UserError(
        `${formatMrlNo(mrlNo)} is already entered.${free ? ` The next free number is ${free}.` : ''}`,
        'mrlNo',
      );
    }
    if (!allowSameBill) await checkSameBill(input);
    const items = await buildItems(input);
    const now = new Date().toISOString();
    await db.receipts.add({
      ...input,
      id: crypto.randomUUID(),
      siteId,
      mrlNo,
      mrlKey: mrlNo.toLowerCase(),
      supplierGst: input.registered ? input.supplierGst : '',
      createdAt: now,
      createdBy: profile.username,
      items,
      cancelled: false,
      history: [],
    });
    await setMeta('changedAt', now);
    return mrlNo;
  });
}

export async function setIssued(
  profile: SiteProfile,
  receiptId: string,
  itemId: string,
  expected: number,
  quantity: number,
): Promise<void> {
  const issued = roundQty(quantity);
  await db.transaction('rw', db.receipts, db.issueLog, db.meta, async () => {
    const receipt = await db.receipts.get(receiptId);
    const item = receipt?.items.find((candidate) => candidate.id === itemId);
    if (!receipt || !item || receipt.siteId !== profile.site.id) {
      throw new UserError('This material was not found.');
    }
    if (receipt.cancelled) throw new UserError('This slip is cancelled.');
    if (item.issued !== expected) {
      throw new UserError(
        `This was changed to ${item.issued} in another window. Check it and type again.`,
      );
    }
    if (!isBetween(issued, 0, item.received)) {
      throw new UserError(
        `The issued quantity must be between 0 and ${item.received}, the quantity received.`,
      );
    }
    if (issued === expected) return;
    const now = new Date().toISOString();
    item.issued = issued;
    await db.receipts.put(receipt);
    await db.issueLog.add({
      id: crypto.randomUUID(),
      itemId,
      oldQty: expected,
      newQty: issued,
      at: now,
      byName: profile.username,
    });
    await setMeta('changedAt', now);
  });
}

export const listIssueChanges = () => db.issueLog.toArray();

export const getDraft = async (userKey: string) => (await db.drafts.get(userKey))?.form;
export const saveDraft = (userKey: string, form: unknown) => db.drafts.put({ userKey, form });
export const deleteDraft = (userKey: string) => db.drafts.delete(userKey);
