import { materialKey } from '../lib/materialKey';
import { roundQty } from '../lib/money';
import { toUnit } from '../lib/units';
import { db, setMeta } from './db';
import { UserError } from './errors';
import { listReceipts, MAX_NUMBER } from './receipts';

export const listMaterials = () => db.materials.toArray();

export async function listMaterialUnits(): Promise<Map<string, string>> {
  const units = new Map<string, string>();
  for (const { cancelled, items } of await listReceipts()) {
    if (cancelled) continue;
    for (const { material, unit } of items) {
      const key = materialKey(material);
      if (!units.has(key)) units.set(key, toUnit(unit) ?? unit);
    }
  }
  return units;
}

export async function setLowLimit(
  name: string,
  unit: string,
  quantity: number | undefined,
): Promise<void> {
  if (quantity !== undefined && !(quantity >= 0 && quantity <= MAX_NUMBER)) {
    throw new UserError('Type a quantity, or leave it empty.');
  }
  const key = materialKey(name);
  const now = new Date().toISOString();
  await db.transaction('rw', db.materials, db.meta, async () => {
    const material = (await db.materials.get(key)) ?? { key, name, limits: {}, limitsAt: '' };
    const limits = { ...material.limits };
    if (quantity === undefined) delete limits[unit.toLowerCase()];
    else limits[unit.toLowerCase()] = roundQty(quantity);
    await db.materials.put({ ...material, limits, limitsAt: now });
    await setMeta('changedAt', now);
  });
}
