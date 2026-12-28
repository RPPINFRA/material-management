import { beforeEach, expect, it } from 'vitest';
import { clearDatabase, createSiteProfile, newItem, newReceipt } from '../test/helpers';
import { db } from './db';
import { listReceipts, saveReceipt, setIssued, suggestMrlNo } from './receipts';
import type { SiteProfile } from './types';

let north: SiteProfile;

beforeEach(async () => {
  await clearDatabase();
  north = await createSiteProfile('North');
});

it('numbers slips from the first one typed, separately for each site', async () => {
  await expect(saveReceipt(north, newReceipt())).rejects.toMatchObject({ field: 'mrlNo' });
  await saveReceipt(north, newReceipt({ mrlNo: 'MRL/009/25-26' }));
  expect(await saveReceipt(north, newReceipt())).toBe('MRL/010/25-26');

  const south = await createSiteProfile('South');
  expect(await suggestMrlNo(south.site.id)).toBe('');
  expect(await saveReceipt(south, newReceipt({ mrlNo: 'mrl/009/25-26' }))).toBe('mrl/009/25-26');
});

it('refuses a used number and names the next free one', async () => {
  await saveReceipt(north, newReceipt({ mrlNo: 'A1' }));
  await expect(saveReceipt(north, newReceipt({ mrlNo: 'a1' }))).rejects.toThrow(/next free.*A2/);
});

it('never gives two slips the same number when saving at once', async () => {
  await saveReceipt(north, newReceipt({ mrlNo: '1' }));
  const numbers = await Promise.all(
    Array.from({ length: 10 }, () => saveReceipt(north, newReceipt())),
  );
  expect(new Set(numbers).size).toBe(10);
});

it('keeps the first spelling of a material', async () => {
  await saveReceipt(north, newReceipt({ mrlNo: '1' }));
  await saveReceipt(north, newReceipt({ items: [newItem({ material: 'ms pipe 50*3mm' })] }));
  const names = (await listReceipts()).flatMap((slip) => slip.items.map((item) => item.material));
  expect(names).toEqual(['MS Pipe 50 x 3 mm', 'MS Pipe 50 x 3 mm']);
});

it('stores several materials but not the same one twice at one rate', async () => {
  const twice = [newItem(), newItem({ material: 'MS PIPE 50x3mm' })];
  await expect(saveReceipt(north, newReceipt({ mrlNo: '1', items: twice }))).rejects.toMatchObject({
    field: 'items.1.material',
  });
  expect(await db.materials.count()).toBe(0);
  const items = [newItem(), newItem({ rate: 120 }), newItem({ material: 'Valve' })];
  await saveReceipt(north, newReceipt({ mrlNo: '1', items }));
  expect((await listReceipts(north.site.id))[0]?.items).toHaveLength(3);
});

it.each([
  [{ supplierGst: '27AAPFU0939F1ZW' }, 'supplierGst'],
  [{ billNo: ' ' }, 'billNo'],
  [{ items: [newItem({ received: 0 })] }, 'items.0.received'],
  [{ items: [newItem({ rate: NaN })] }, 'items.0.rate'],
  [{ items: [newItem({ material: '--' })] }, 'items.0.material'],
])('refuses a slip with a wrong value: %o', async (changes, field) => {
  await expect(saveReceipt(north, newReceipt({ mrlNo: '1', ...changes }))).rejects.toMatchObject({
    field,
  });
});

it('drops GST for an unregistered dealer', async () => {
  await saveReceipt(north, newReceipt({ mrlNo: '1', registered: false, supplierGst: '' }));
  expect((await listReceipts())[0]).toMatchObject({ supplierGst: '', items: [{ gst: 0 }] });
});

it('changes the issued quantity within limits and logs it', async () => {
  await saveReceipt(north, newReceipt({ mrlNo: '1' }));
  const slip = (await listReceipts())[0]!;
  const itemId = slip.items[0]!.id;
  await setIssued(north, slip.id, itemId, 0, 4);
  await expect(setIssued(north, slip.id, itemId, 0, 5)).rejects.toThrow('changed to 4');
  await expect(setIssued(north, slip.id, itemId, 4, 11)).rejects.toThrow('between 0 and 10');
  await expect(setIssued(north, slip.id, itemId, 4, NaN)).rejects.toThrow('between 0 and 10');

  const south = await createSiteProfile('South');
  await expect(setIssued(south, slip.id, itemId, 4, 5)).rejects.toThrow('not found');

  expect((await listReceipts())[0]?.items[0]?.issued).toBe(4);
  expect(await db.issueLog.toArray()).toMatchObject([{ oldQty: 0, newQty: 4, byName: 'North' }]);
});
