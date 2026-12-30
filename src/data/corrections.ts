import { formatDate, formatMrlNo, formatQty, formatRate } from '../lib/format';
import { db, setMeta } from './db';
import { UserError } from './errors';
import { buildItems, checkReceipt, checkSameBill, isUsed } from './receipts';
import type { Item, NewReceipt, Receipt, SiteProfile, SlipChange } from './types';

type FieldChange = SlipChange['changes'][number];

const plain = (value: string) => value;

const SLIP_FIELDS = [
  ['mrlNo', 'MRL number', plain],
  ['receivedDate', 'Received date', formatDate],
  ['place', 'Place', plain],
  ['billNo', 'Bill number', plain],
  ['billDate', 'Bill date', formatDate],
  ['invoiceNo', 'Invoice number', plain],
  ['invoiceDate', 'Invoice date', formatDate],
  ['poNo', 'Purchase order number', plain],
  ['poDate', 'Purchase order date', formatDate],
  ['supplier', 'Supplier name', plain],
  ['supplierGst', 'Supplier GST number', plain],
  ['transport', 'Transport', plain],
  ['unloading', 'Unloading site', plain],
] as const;

const ITEM_FIELDS = [
  ['material', 'Material', String],
  ['unit', 'Unit', String],
  ['billQty', 'Bill quantity', formatQty],
  ['received', 'Received quantity', formatQty],
  ['rate', 'Rate ₹', formatRate],
  ['gst', 'GST %', formatQty],
  ['tcNo', 'Test certificate', String],
  ['remarks', 'Remarks', String],
] as const;

const describeItem = (item: Item) =>
  `${item.material}, ${formatQty(item.received)} ${item.unit} at ₹${formatRate(item.rate)}`;

export function findChanges(before: Receipt, after: Receipt): FieldChange[] {
  const changes: FieldChange[] = [];
  for (const [field, what, format] of SLIP_FIELDS) {
    if (before[field] !== after[field]) {
      changes.push({ what, before: format(before[field]), after: format(after[field]) });
    }
  }
  for (const item of after.items) {
    const old = before.items.find(({ id }) => id === item.id);
    if (!old) {
      changes.push({ what: 'Material added', before: '', after: describeItem(item) });
      continue;
    }
    for (const [field, label, format] of ITEM_FIELDS) {
      if (old[field] === item[field]) continue;
      const show = format as (value: string | number) => string;
      const what = field === 'material' ? label : `${label} of ${item.material}`;
      changes.push({ what, before: show(old[field]), after: show(item[field]) });
    }
  }
  for (const old of before.items) {
    if (!after.items.some(({ id }) => id === old.id)) {
      changes.push({ what: 'Material removed', before: describeItem(old), after: '' });
    }
  }
  return changes;
}

async function getOwnSlip(profile: SiteProfile, id: string, version: number): Promise<Receipt> {
  const receipt = await db.receipts.get(id);
  if (!receipt || receipt.siteId !== profile.site.id) {
    throw new UserError('This slip was not found.');
  }
  if (receipt.history.length !== version) {
    throw new UserError('This slip was changed in another window. Open it again.');
  }
  return receipt;
}

const logEntry = (
  profile: SiteProfile,
  kind: SlipChange['kind'],
  reason: string,
  changes: FieldChange[] = [],
): SlipChange => ({
  id: crypto.randomUUID(),
  at: new Date().toISOString(),
  byName: profile.username,
  kind,
  reason: reason.trim(),
  changes,
});

async function store(receipt: Receipt, entry: SlipChange) {
  await db.receipts.put({ ...receipt, history: [...receipt.history, entry] });
  await setMeta('changedAt', entry.at);
}

export async function correctReceipt(
  profile: SiteProfile,
  original: Receipt,
  input: NewReceipt,
  reason: string,
  allowSameBill = false,
): Promise<void> {
  checkReceipt(input);
  const mrlNo = input.mrlNo.trim();
  if (!mrlNo) throw new UserError('Enter the MRL number.', 'mrlNo');
  await db.transaction('rw', db.receipts, db.materials, db.sites, db.meta, async () => {
    const before = await getOwnSlip(profile, original.id, original.history.length);
    if (before.cancelled) throw new UserError('This slip is cancelled. Restore it first.');
    const mrlKey = mrlNo.toLowerCase();
    if (mrlKey !== before.mrlKey && (await isUsed(before.siteId, mrlNo))) {
      throw new UserError(`${formatMrlNo(mrlNo)} is already entered.`, 'mrlNo');
    }
    for (const old of before.items) {
      const index = input.items.findIndex(({ id }) => id === old.id);
      const received = input.items[index]?.received ?? 0;
      if (received >= old.issued) continue;
      const issued = `${formatQty(old.issued)} ${old.unit} of ${old.material} is already issued.`;
      if (index < 0) {
        throw new UserError(`${issued} Set its issued quantity to 0 before removing it.`);
      }
      throw new UserError(
        `${issued} The received quantity cannot be less.`,
        `items.${index}.received`,
      );
    }
    if (!allowSameBill) await checkSameBill(input, before.id);
    const after: Receipt = {
      ...before,
      ...input,
      mrlNo,
      mrlKey,
      supplierGst: input.registered ? input.supplierGst : '',
      items: await buildItems(input, before.items),
    };
    const changes = findChanges(before, after);
    if (changes.length > 0) await store(after, logEntry(profile, 'corrected', reason, changes));
  });
}

export async function cancelReceipt(
  profile: SiteProfile,
  { id, history }: Receipt,
  reason: string,
): Promise<void> {
  if (!reason.trim()) throw new UserError('Write why this slip is cancelled.', 'reason');
  await db.transaction('rw', db.receipts, db.meta, async () => {
    const receipt = await getOwnSlip(profile, id, history.length);
    if (receipt.cancelled) return;
    const issued = receipt.items.find((item) => item.issued > 0);
    if (issued) {
      throw new UserError(
        `${formatQty(issued.issued)} ${issued.unit} of ${issued.material} is already issued. Set its issued quantity to 0 first.`,
      );
    }
    await store({ ...receipt, cancelled: true }, logEntry(profile, 'cancelled', reason));
  });
}

export async function restoreReceipt(
  profile: SiteProfile,
  { id, history }: Receipt,
): Promise<void> {
  await db.transaction('rw', db.receipts, db.meta, async () => {
    const receipt = await getOwnSlip(profile, id, history.length);
    if (!receipt.cancelled) return;
    await store({ ...receipt, cancelled: false }, logEntry(profile, 'restored', ''));
  });
}
