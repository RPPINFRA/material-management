import { addSite } from '../data/accounts';
import { db } from '../data/db';
import type { NewItem, NewReceipt, SiteProfile } from '../data/types';

export async function clearDatabase() {
  await Promise.all(db.tables.map((table) => table.clear()));
}

export async function createSiteProfile(name: string): Promise<SiteProfile> {
  const site = await addSite(name, '');
  return { key: name.toLowerCase(), username: name, role: 'site', site };
}

export const newItem = (changes: Partial<NewItem> = {}): NewItem => ({
  material: 'MS Pipe 50 x 3 mm',
  unit: 'nos',
  billQty: 10,
  received: 10,
  rate: 100,
  gst: 18,
  tcNo: '',
  remarks: '',
  ...changes,
});

let bills = 0;

export const newReceipt = (changes: Partial<NewReceipt> = {}): NewReceipt => ({
  mrlNo: '',
  receivedDate: '2026-12-28',
  place: '',
  billNo: `B${++bills}`,
  billDate: '',
  invoiceNo: '',
  invoiceDate: '',
  poNo: 'P1',
  poDate: '',
  supplier: 'Pipe Traders',
  registered: true,
  supplierGst: '27AAPFU0939F1ZV',
  transport: '',
  unloading: '',
  items: [newItem()],
  ...changes,
});
