export interface Site {
  id: string;
  name: string;
  /** Lower-case name. Two sites cannot have the same one. */
  nameKey: string;
  place: string;
}

export interface User {
  /** Lower-case user name. */
  key: string;
  username: string;
  password: string;
  /** The site this login enters slips for. An administrator has none. */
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

/** One slip: a delivery from one supplier with the materials on it. */
export interface Receipt {
  id: string;
  siteId: string;
  mrlNo: string;
  /** Lower-case MRL number, unique within a site. */
  mrlKey: string;
  receivedDate: string;
  place: string;
  billNo: string;
  billDate: string;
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
}

export interface Material {
  key: string;
  name: string;
}

export interface IssueChange {
  id: string;
  itemId: string;
  oldQty: number;
  newQty: number;
  at: string;
  byName: string;
}

export type NewItem = Omit<Item, 'id' | 'issued'>;
export type NewReceipt = Omit<
  Receipt,
  'id' | 'siteId' | 'mrlKey' | 'createdAt' | 'createdBy' | 'items'
> & { items: NewItem[] };

/** The signed-in person. */
export type Profile = { key: string; username: string } & (
  { role: 'admin' } | { role: 'site'; site: Site }
);
export type SiteProfile = Extract<Profile, { role: 'site' }>;
