import { beforeEach, describe, expect, it } from 'vitest';
import { clearDatabase, createSiteProfile, newItem, newReceipt } from '../test/helpers';
import firstVersionBackup from '../test/first-version-backup.json';
import { listSites } from './accounts';
import { addBackup, countNewSlips, makeBackup } from './backup';
import { parseBackup } from './backupFormat';
import { getBackupStatus, markBackedUp } from './backupStatus';
import { db } from './db';
import { listReceipts, saveReceipt, setIssued } from './receipts';

beforeEach(clearDatabase);

/** Makes a device with one site and one slip, and returns its backup. */
async function backupOfDevice(siteName: string, mrlNo: string) {
  const profile = await createSiteProfile(siteName);
  await saveReceipt(profile, newReceipt({ mrlNo }));
  const { file } = await makeBackup();
  await clearDatabase();
  return file;
}

it('restores a backup on an empty device', async () => {
  const file = await backupOfDevice('North', '1');
  await addBackup(parseBackup(file));
  expect(await listReceipts()).toMatchObject([{ mrlNo: '1', items: [{ received: 10 }] }]);
  expect(await listSites()).toMatchObject([{ name: 'North' }]);
});

it('combines the backups of several devices', async () => {
  const north = await backupOfDevice('North', '1');
  const south = await backupOfDevice('South', '1');
  const sameSite = await backupOfDevice('NORTH', '2');
  for (const file of [north, south, sameSite, north]) await addBackup(parseBackup(file));
  expect(await listReceipts()).toHaveLength(3);
  expect((await listSites()).map((site) => site.name)).toEqual(['North', 'South']);
  expect(await countNewSlips(parseBackup(north))).toBe(0);
});

it('refuses different slips with one number at one site, and changes nothing', async () => {
  const first = await backupOfDevice('North', '1');
  const second = await backupOfDevice('North', '1');
  await addBackup(parseBackup(first));
  const before = await makeBackup();
  await expect(addBackup(parseBackup(second))).rejects.toThrow('already uses at the same site: 1.');
  const after = await makeBackup();
  expect(JSON.parse(after.file)).toMatchObject({
    receipts: (JSON.parse(before.file) as { receipts: unknown[] }).receipts,
  });
});

it('keeps the latest issued quantity whichever way backups are added', async () => {
  const profile = await createSiteProfile('North');
  await saveReceipt(profile, newReceipt({ mrlNo: '1' }));
  const old = await makeBackup();
  const slip = (await listReceipts())[0]!;
  await setIssued(profile, slip.id, slip.items[0]!.id, 0, 4);
  const latest = await makeBackup();

  await addBackup(parseBackup(old.file));
  expect((await listReceipts())[0]?.items[0]?.issued).toBe(4);

  await clearDatabase();
  await addBackup(parseBackup(old.file));
  await addBackup(parseBackup(latest.file));
  expect((await listReceipts())[0]?.items[0]?.issued).toBe(4);
  expect(await db.issueLog.count()).toBe(1);
});

it('knows when there is work that is not in a backup', async () => {
  expect(await getBackupStatus()).toEqual({ last: undefined, hasUnsaved: false });
  const profile = await createSiteProfile('North');
  expect((await getBackupStatus()).hasUnsaved).toBe(true);
  await markBackedUp(new Date(Date.now() + 1000).toISOString());
  expect((await getBackupStatus()).hasUnsaved).toBe(false);
  await markBackedUp('2020-01-01T00:00:00.000Z');
  await saveReceipt(profile, newReceipt({ mrlNo: '1', items: [newItem()] }));
  expect((await getBackupStatus()).hasUnsaved).toBe(true);
});

describe('a file from the first version of the app', () => {
  const file = JSON.stringify(firstVersionBackup);

  it('is added, with sites made from the names on the slips', async () => {
    await addBackup(parseBackup(file));
    await addBackup(parseBackup(file));
    expect(await listReceipts()).toMatchObject([
      { mrlNo: 'MRL/010/25-26', items: [{ issued: 4, rate: 123.455 }] },
      { mrlNo: 'MRL/009/25-26', items: [{ issued: 0 }] },
    ]);
    expect((await listSites()).map((site) => site.name)).toEqual(['Testing']);
    expect(await db.issueLog.count()).toBe(1);
  });
});

describe('a wrong file', () => {
  it.each([
    ['not json', 'not a backup file'],
    ['{"app":"other","format":1}', 'not a backup of this app'],
    ['{"app":"material-received-list","format":3}', 'newer version'],
    ['{"app":"material-received-list","format":2}', 'damaged'],
    [JSON.stringify({ ...firstVersionBackup, receipts: [] }), 'damaged'],
  ])('is refused: %s', (file, message) => {
    expect(() => parseBackup(file)).toThrow(message);
  });
});
