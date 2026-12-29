import { beforeEach, expect, it } from 'vitest';
import { clearDatabase, createSiteProfile, newItem, newReceipt } from '../test/helpers';
import { addBackup, compareBackup, makeBackup } from './backup';
import { parseBackup } from './backupFormat';
import { cancelReceipt, correctReceipt, restoreReceipt } from './corrections';
import { db } from './db';
import { listMaterialUnits, setLowLimit } from './materials';
import { listReceipts, saveReceipt, setIssued } from './receipts';
import type { NewReceipt, Receipt, SiteProfile } from './types';

let north: SiteProfile;

beforeEach(async () => {
  await clearDatabase();
  north = await createSiteProfile('North');
});

async function saveSlip(changes: Partial<NewReceipt> = {}): Promise<Receipt> {
  const mrlNo = await saveReceipt(north, newReceipt({ mrlNo: '1', ...changes }));
  return find(mrlNo);
}

async function find(mrlNo: string): Promise<Receipt> {
  const slip = (await listReceipts()).find((receipt) => receipt.mrlNo === mrlNo);
  if (!slip) throw new Error(`No slip ${mrlNo}`);
  return slip;
}

const edit = (slip: Receipt, changes: Partial<NewReceipt>): NewReceipt => ({ ...slip, ...changes });

it('corrects a slip, keeps what is issued and records the change', async () => {
  const slip = await saveSlip();
  const [item] = slip.items;
  await setIssued(north, slip.id, item!.id, 0, 4);
  const input = edit(slip, {
    supplier: 'Better Traders',
    items: [
      { ...item!, received: 8 },
      { ...newItem({ material: 'Valve' }), id: 'new' },
    ],
  });
  await correctReceipt(north, slip, input, 'Counted again');

  const after = await find('1');
  expect(after.items).toMatchObject([
    { id: item!.id, received: 8, issued: 4 },
    { material: 'Valve', issued: 0 },
  ]);
  expect(after.history).toMatchObject([
    {
      kind: 'corrected',
      byName: 'North',
      reason: 'Counted again',
      changes: [
        { what: 'Supplier name', before: 'Pipe Traders', after: 'Better Traders' },
        { what: 'Received quantity of MS Pipe 50 x 3 mm', before: '10', after: '8' },
        { what: 'Material added', after: 'Valve, 10 nos at ₹100.00' },
      ],
    },
  ]);
});

it('records nothing when nothing was changed', async () => {
  const slip = await saveSlip();
  await correctReceipt(north, slip, edit(slip, {}), '');
  expect((await find('1')).history).toEqual([]);
});

it('never lets a correction go below what is already issued', async () => {
  const slip = await saveSlip();
  const [item] = slip.items;
  await setIssued(north, slip.id, item!.id, 0, 4);
  await expect(
    correctReceipt(north, slip, edit(slip, { items: [{ ...item!, received: 3 }] }), ''),
  ).rejects.toMatchObject({ field: 'items.0.received' });
  await expect(
    correctReceipt(north, slip, edit(slip, { items: [newItem({ material: 'Valve' })] }), ''),
  ).rejects.toThrow('Set its issued quantity to 0');
  await expect(cancelReceipt(north, slip, 'Wrong')).rejects.toThrow('already issued');
  expect((await find('1')).items).toMatchObject([{ received: 10, issued: 4 }]);
});

it('refuses a used number, another site and a slip changed meanwhile', async () => {
  const slip = await saveSlip();
  await saveSlip({ mrlNo: '2' });
  await expect(correctReceipt(north, slip, edit(slip, { mrlNo: '2' }), '')).rejects.toThrow(
    'already entered',
  );
  const south = await createSiteProfile('South');
  await expect(cancelReceipt(south, slip, 'Wrong')).rejects.toThrow('not found');
  await correctReceipt(north, slip, edit(slip, { place: 'Salem' }), '');
  await expect(correctReceipt(north, slip, edit(slip, { place: 'Erode' }), '')).rejects.toThrow(
    'another window',
  );
});

it('cancels a slip with a reason, keeps its number, and restores it', async () => {
  const slip = await saveSlip();
  await expect(cancelReceipt(north, slip, ' ')).rejects.toMatchObject({ field: 'reason' });
  await cancelReceipt(north, slip, 'Wrong site');
  const cancelled = await find('1');
  expect(cancelled.cancelled).toBe(true);
  await expect(setIssued(north, slip.id, slip.items[0]!.id, 0, 1)).rejects.toThrow('cancelled');
  await expect(saveReceipt(north, newReceipt({ mrlNo: '1' }))).rejects.toThrow('already entered');
  await restoreReceipt(north, cancelled);
  expect(await find('1')).toMatchObject({
    cancelled: false,
    history: [{ kind: 'cancelled', reason: 'Wrong site' }, { kind: 'restored' }],
  });
});

it('warns about a bill that is already entered, unless it is allowed', async () => {
  const slip = await saveSlip({ billNo: 'AB 12' });
  const again = newReceipt({ mrlNo: '2', billNo: 'ab12', supplier: 'pipe  traders' });
  await expect(saveReceipt(north, again)).rejects.toThrow('already entered as MRL 1 at North.');
  await expect(
    saveReceipt(north, { ...again, supplier: 'Another name', supplierGst: slip.supplierGst }),
  ).rejects.toThrow('already entered');
  expect(await saveReceipt(north, again, true)).toBe('2');
  const other = newReceipt({ mrlNo: '3', billNo: 'AB 12', supplier: 'Other', registered: false });
  expect(await saveReceipt(north, other)).toBe('3');

  await cancelReceipt(north, slip, 'Entered twice');
  await cancelReceipt(north, await find('2'), 'Entered twice');
  expect(await saveReceipt(north, { ...again, mrlNo: '4' })).toBe('4');
});

it('takes the latest correction from a backup, whichever way it is added', async () => {
  const slip = await saveSlip();
  await setIssued(north, slip.id, slip.items[0]!.id, 0, 2);
  const old = parseBackup((await makeBackup()).file);
  await correctReceipt(north, await find('1'), edit(slip, { supplier: 'Better Traders' }), '');
  const latest = parseBackup((await makeBackup()).file);

  await addBackup(old);
  expect(await find('1')).toMatchObject({ supplier: 'Better Traders', history: [{}] });

  await clearDatabase();
  await addBackup(old);
  expect(await compareBackup(latest)).toEqual({ newSlips: 0, correctedSlips: 1 });
  await addBackup(latest);
  expect(await find('1')).toMatchObject({
    supplier: 'Better Traders',
    items: [{ issued: 2 }],
    history: [{ kind: 'corrected' }],
  });
});

it('makes a backup that can be added after a used material was removed', async () => {
  const slip = await saveSlip({ items: [newItem(), newItem({ material: 'Valve' })] });
  const valve = slip.items[1]!;
  await setIssued(north, slip.id, valve.id, 0, 2);
  await setIssued(north, slip.id, valve.id, 2, 0);
  await correctReceipt(north, slip, edit(slip, { items: [slip.items[0]!] }), '');
  const { file } = await makeBackup();
  await clearDatabase();
  await addBackup(parseBackup(file));
  expect((await find('1')).items).toHaveLength(1);
});

it('remembers the unit of a material from its latest slip', async () => {
  await saveSlip({ receivedDate: '2026-12-01', items: [newItem({ unit: 'Kg' })] });
  await saveSlip({ mrlNo: '2', receivedDate: '2026-12-02', items: [newItem({ unit: 'MT' })] });
  expect([...(await listMaterialUnits()).values()]).toEqual(['MT']);
  await cancelReceipt(north, await find('2'), 'Wrong unit');
  expect([...(await listMaterialUnits()).values()]).toEqual(['Kg']);
});

it('keeps the newest low-stock limit when backups are added', async () => {
  await saveSlip();
  await setLowLimit('MS Pipe 50 x 3 mm', 'nos', 5);
  const first = parseBackup((await makeBackup()).file);
  await db.materials.toCollection().modify((material) => {
    material.limits = { nos: 9 };
    material.limitsAt = '2999-01-01T00:00:00.000Z';
  });
  await addBackup(first);
  expect(await db.materials.toArray()).toMatchObject([{ limits: { nos: 9 } }]);
  await setLowLimit('MS Pipe 50 x 3 mm', 'NOS', undefined);
  expect(await db.materials.toArray()).toMatchObject([{ limits: {} }]);
  await expect(setLowLimit('MS Pipe 50 x 3 mm', 'nos', -1)).rejects.toThrow('Type a quantity');
});
