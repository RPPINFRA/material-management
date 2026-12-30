import { Dexie, type EntityTable, type Table } from 'dexie';
import type { IssueChange, Material, Receipt, Site, User } from './types';

interface Draft {
  userKey: string;
  form: unknown;
}

export type BackupEvery = 'hour' | 'day' | 'week';

export interface BackupPlan {
  key: 'backup';
  folder: FileSystemDirectoryHandle;
  every: BackupEvery;
  savedAt: string;
}

interface MetaValues {
  session: string;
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
  declare folders: EntityTable<BackupPlan, 'key'>;
  declare meta: Table<{ key: string; value: string }, string>;

  constructor() {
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
    this.version(2)
      .stores({ folders: 'key' })
      .upgrade(async (transaction) => {
        await transaction
          .table<Receipt>('receipts')
          .toCollection()
          .modify((receipt) => {
            receipt.cancelled = false;
            receipt.history = [];
            receipt.invoiceNo = '';
            receipt.invoiceDate = '';
          });
        await transaction
          .table<Material>('materials')
          .toCollection()
          .modify((material) => {
            material.limits = {};
            material.limitsAt = '';
          });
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
