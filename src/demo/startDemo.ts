import { hasUsers } from '../data/accounts';
import { db, setMeta } from '../data/db';
import type { User } from '../data/types';
import { hashPassword } from '../lib/password';
import { createSampleData } from './sampleData';

/** The password of every login in the demo. It protects nothing. */
const DEMO_PASSWORD = 'demo-only';

/** Puts the demo back to its start: sample slips, signed in as administrator. */
export async function fillWithSampleData(): Promise<void> {
  const sample = createSampleData(new Date());
  const password = await hashPassword(DEMO_PASSWORD);
  const users: User[] = [
    { key: 'admin', username: 'Admin', password, siteId: null },
    ...sample.sites.map((site) => ({
      key: `${site.nameKey} store`,
      username: `${site.name} store`,
      password,
      siteId: site.id,
    })),
  ];
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()));
    await db.sites.bulkAdd(sample.sites);
    await db.users.bulkAdd(users);
    await db.receipts.bulkAdd(sample.receipts);
    await db.materials.bulkAdd(sample.materials);
    await db.issueLog.bulkAdd(sample.issueLog);
    await setMeta('changedAt', new Date().toISOString());
    await setMeta('session', 'admin');
  });
}

export async function startDemo(): Promise<void> {
  if (!(await hasUsers())) await fillWithSampleData();
}
