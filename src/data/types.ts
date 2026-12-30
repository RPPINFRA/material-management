export interface Site {
  id: string;
  name: string;
  nameKey: string;
  place: string;
}

export interface User {
  key: string;
  username: string;
  password: string;
  siteId: string | null;
}

export interface Item {
  id: string;
  material: string;
  unit: string;
  billQty: number;
  received: number;
  rate: number;
  gst: number;
  issued: number;
  tcNo: string;
  remarks: string;
}

export interface Receipt {
  id: string;
  siteId: string;
  mrlNo: string;
  mrlKey: string;
  receivedDate: string;
  place: string;
  billNo: string;
  billDate: string;
  invoiceNo: string;
  invoiceDate: string;
  poNo: string;
  poDate: string;
  supplier: string;
  registered: boolean;
  supplierGst: string;
  transport: string;
  unloading: string;
  createdAt: string;
  createdBy: string;
  items: Item[];
  cancelled: boolean;
  history: SlipChange[];
}

export interface SlipChange {
  id: string;
  at: string;
  byName: string;
  kind: 'corrected' | 'cancelled' | 'restored';
  reason: string;
  changes: { what: string; before: string; after: string }[];
}

export interface Material {
  key: string;
  name: string;
  limits: Record<string, number>;
  limitsAt: string;
}

export interface IssueChange {
  id: string;
  itemId: string;
  oldQty: number;
  newQty: number;
  at: string;
  byName: string;
}

export type NewItem = Omit<Item, 'id' | 'issued'> & { id?: string };
export type NewReceipt = Omit<
  Receipt,
  'id' | 'siteId' | 'mrlKey' | 'createdAt' | 'createdBy' | 'items' | 'cancelled' | 'history'
> & { items: NewItem[] };

export type Profile = { key: string; username: string } & (
  { role: 'admin' } | { role: 'site'; site: Site }
);
export type SiteProfile = Extract<Profile, { role: 'site' }>;
