import * as z from 'zod';
import { isValidGstNo } from '../lib/gst';
import { materialKey } from '../lib/materialKey';
import { UserError } from './errors';
import { MAX_NUMBER } from './receipts';
import type { IssueChange, Material, Receipt, Site } from './types';

z.config({ jitless: true });

export const BACKUP_APP = 'material-received-list';
export const BACKUP_FORMAT = 3;

export interface Backup {
  madeAt: string;
  sites: Site[];
  receipts: Receipt[];
  materials: Material[];
  issueLog: IssueChange[];
}

const text = z.string();
const filled = text.refine((value) => value.trim() !== '');
const timestamp = z.iso.datetime();
const date = z.iso.date();
const optionalDate = z.union([date, z.literal('')]);
const quantity = z.number().min(0).max(MAX_NUMBER);
const received = z.number().min(0.001).max(MAX_NUMBER);
const percent = z.number().min(0).max(100);
const materialName = text.refine((value) => materialKey(value) !== '');
const gstNo = text.refine((value) => value === '' || isValidGstNo(value));

const isUnique = (values: string[]) => new Set(values).size === values.length;

const currentFormat = z.object({
  madeAt: timestamp,
  sites: z.array(z.object({ id: filled, name: filled, nameKey: filled, place: text })),
  receipts: z.array(
    z.object({
      id: filled,
      siteId: filled,
      mrlNo: filled,
      mrlKey: filled,
      receivedDate: date,
      place: text,
      billNo: filled,
      billDate: optionalDate,
      invoiceNo: text.default(''),
      invoiceDate: optionalDate.default(''),
      poNo: filled,
      poDate: optionalDate,
      supplier: filled,
      registered: z.boolean(),
      supplierGst: gstNo,
      transport: text,
      unloading: text,
      createdAt: timestamp,
      createdBy: text,
      items: z
        .array(
          z.object({
            id: filled,
            material: materialName,
            unit: filled,
            billQty: quantity,
            received,
            rate: quantity,
            gst: percent,
            issued: quantity,
            tcNo: text,
            remarks: text,
          }),
        )
        .min(1),
      cancelled: z.boolean().default(false),
      history: z
        .array(
          z.object({
            id: filled,
            at: timestamp,
            byName: text,
            kind: z.enum(['corrected', 'cancelled', 'restored']),
            reason: text,
            changes: z.array(z.object({ what: text, before: text, after: text })),
          }),
        )
        .default([]),
    }),
  ),
  materials: z.array(
    z.object({
      key: filled,
      name: materialName,
      limits: z.record(z.string(), quantity).default({}),
      limitsAt: text.default(''),
    }),
  ),
  issueLog: z.array(
    z.object({
      id: filled,
      itemId: filled,
      oldQty: quantity,
      newQty: quantity,
      at: timestamp,
      byName: text,
    }),
  ),
});

const firstFormat = z.object({
  made_at: timestamp,
  receipts: z.array(
    z.object({
      id: filled,
      site_name: filled,
      mrl_no: filled,
      received_date: date,
      place: text,
      bill_no: filled,
      bill_date: optionalDate,
      po_no: filled,
      po_date: optionalDate,
      supplier: filled,
      supplier_gst: gstNo,
      registered: z.boolean(),
      transport: text,
      unloading: text,
      created_at: timestamp,
      created_by: text,
      items: z.array(
        z.object({
          id: filled,
          material: materialName,
          unit: filled,
          bill_qty: quantity,
          received,
          rate: quantity,
          gst: percent,
          issued: quantity,
          tc_no: text,
          remarks: text,
        }),
      ),
    }),
  ),
  materials: z.array(z.object({ name: materialName })),
  issue_log: z.array(
    z.object({
      item_id: filled,
      old_qty: quantity,
      new_qty: quantity,
      at: timestamp,
      by_name: text,
    }),
  ),
});

function convertFirstFormat(old: z.infer<typeof firstFormat>): unknown {
  const sites = new Map<string, Site>();
  const siteIdFor = (siteName: string) => {
    const name = siteName.trim().replace(/\s+/g, ' ');
    const nameKey = name.toLowerCase();
    const site = sites.get(nameKey) ?? { id: crypto.randomUUID(), name, nameKey, place: '' };
    sites.set(nameKey, site);
    return site.id;
  };
  const receipts = old.receipts.map((slip) => ({
    id: slip.id,
    siteId: siteIdFor(slip.site_name),
    mrlNo: slip.mrl_no,
    mrlKey: slip.mrl_no.toLowerCase(),
    receivedDate: slip.received_date,
    place: slip.place,
    billNo: slip.bill_no,
    billDate: slip.bill_date,
    poNo: slip.po_no,
    poDate: slip.po_date,
    supplier: slip.supplier,
    registered: slip.registered,
    supplierGst: slip.supplier_gst,
    transport: slip.transport,
    unloading: slip.unloading,
    createdAt: slip.created_at,
    createdBy: slip.created_by,
    items: slip.items.map(({ bill_qty, tc_no, ...item }) => ({
      ...item,
      billQty: bill_qty,
      tcNo: tc_no,
    })),
  }));
  return {
    madeAt: old.made_at,
    sites: [...sites.values()],
    receipts,
    materials: old.materials.map(({ name }) => ({ key: materialKey(name), name })),
    issueLog: old.issue_log.map((change, index) => ({
      id: `${change.item_id}:${change.at}:${index}`,
      itemId: change.item_id,
      oldQty: change.old_qty,
      newQty: change.new_qty,
      at: change.at,
      byName: change.by_name,
    })),
  };
}

function isConsistent({ sites, receipts, materials, issueLog }: Backup): boolean {
  const items = receipts.flatMap((receipt) => receipt.items);
  const siteIds = new Set(sites.map((site) => site.id));
  const itemIds = new Set(items.map((item) => item.id));
  return (
    isUnique(sites.map((site) => site.id)) &&
    isUnique(sites.map((site) => site.nameKey)) &&
    isUnique(receipts.map((receipt) => receipt.id)) &&
    isUnique(receipts.map((receipt) => `${receipt.siteId} ${receipt.mrlKey}`)) &&
    isUnique(items.map((item) => item.id)) &&
    isUnique(materials.map((material) => material.key)) &&
    isUnique(issueLog.map((change) => change.id)) &&
    sites.every((site) => site.nameKey === site.name.toLowerCase()) &&
    receipts.every((receipt) => receipt.mrlKey === receipt.mrlNo.toLowerCase()) &&
    materials.every((material) => material.key === materialKey(material.name)) &&
    receipts.every((receipt) => siteIds.has(receipt.siteId)) &&
    items.every((item) => item.issued <= item.received) &&
    issueLog.every((change) => itemIds.has(change.itemId))
  );
}

const header = z.object({ app: z.literal(BACKUP_APP), format: z.number() });

export function parseBackup(file: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(file);
  } catch {
    throw new UserError('This is not a backup file, or it is not complete. Nothing was changed.');
  }
  const head = header.safeParse(data);
  if (!head.success) {
    throw new UserError('This file is not a backup of this app. Nothing was changed.');
  }
  if (head.data.format > BACKUP_FORMAT) {
    throw new UserError(
      'This backup was made by a newer version of the app. Update the app first. Nothing was changed.',
    );
  }
  if (head.data.format === 1) {
    const old = firstFormat.safeParse(data);
    data = old.success ? convertFirstFormat(old.data) : undefined;
  }
  const backup = currentFormat.safeParse(data);
  if (!backup.success || !isConsistent(backup.data)) {
    throw new UserError('This backup file is damaged. Nothing was changed.');
  }
  return backup.data;
}
