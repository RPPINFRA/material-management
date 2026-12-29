import { Dexie } from 'dexie';
import { expect, it } from 'vitest';
import { newReceipt } from '../test/helpers';

it('opens the data of an earlier version and fills in what is new', async () => {
  const old = new Dexie('material-received-list');
  old.version(1).stores({
    sites: 'id, &nameKey',
    users: 'key, siteId',
    receipts: 'id, siteId, &[siteId+mrlKey], [siteId+createdAt]',
    materials: 'key',
    issueLog: 'id, itemId',
    drafts: 'userKey',
    meta: 'key',
  });
  await old.table('receipts').add({
    ...newReceipt({ mrlNo: '1' }),
    id: 'r1',
    siteId: 's1',
    mrlKey: '1',
    createdAt: '2026-12-01T00:00:00.000Z',
  });
  await old.table('materials').add({ key: 'valve', name: 'Valve' });
  old.close();

  const { db } = await import('./db');
  expect(await db.receipts.toArray()).toMatchObject([
    { id: 'r1', mrlNo: '1', cancelled: false, history: [] },
  ]);
  expect(await db.materials.toArray()).toEqual([
    { key: 'valve', name: 'Valve', limits: {}, limitsAt: '' },
  ]);
});
