import { Dexie, type EntityTable, type Table } from 'dexie';
import type { IssueChange, Material, Receipt, Site, User } from './types';

interface Draft {
  userKey: string;
  form: unknown;
}

interface MetaValues {
  /** Key of the signed-in user. */
  session: string;
  /** When slips, sites or issued quantities last changed on this device. */
  changedAt: string;
  lastBackupAt: string;
}

class AppDatabase extends Dexie {
  declare sites: EntityTable<Site, 'id'>;
  declare users: EntityTable<User, 'key'>;
  declare receipts: EntityTable<Receipt, 'id'>;
  declare materials: EntityTable<Material, 'key'>;
  declare issueLog: EntityTable<IssueChange, 'id'>;
  declare drafts: EntityTable<Draft, 'userKey'>;
  declare meta: Table<{ key: string; value: string }, string>;

  constructor() {
    // The older app on the same origin uses "mrl-local", so this name must stay different. The demo
    // has a database of its own, so sample slips never mix with real ones.
    super(
      import.meta.env.MODE === 'demo' ? 'material-received-list-demo' : 'material-received-list',
    );
    this.version(1).stores({
      sites: 'id, &nameKey',
      users: 'key, siteId',
      receipts: 'id, siteId, &[siteId+mrlKey], [siteId+createdAt]',
      materials: 'key',
      issueLog: 'id, itemId',
      drafts: 'userKey',
      meta: 'key',
    });
  }
}

export const db = new AppDatabase();

export async function getMeta(key: keyof MetaValues): Promise<string | undefined> {
  return (await db.meta.get(key))?.value;
}

export async function setMeta(key: keyof MetaValues, value: string): Promise<void> {
  await db.meta.put({ key, value });
}
