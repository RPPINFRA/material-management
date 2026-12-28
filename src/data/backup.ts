import { BACKUP_APP, BACKUP_FORMAT, type Backup } from './backupFormat';
import { db, getMeta, setMeta } from './db';
import { UserError } from './errors';
import type { IssueChange, Receipt } from './types';

const backupTables = [db.sites, db.receipts, db.materials, db.issueLog];

/** Everything on this device except the logins, as the text of a backup file. */
export async function makeBackup() {
  return db.transaction('r', backupTables, async () => {
    const [sites, receipts, materials, issueLog] = await Promise.all([
      db.sites.toArray(),
      db.receipts.toArray(),
      db.materials.toArray(),
      db.issueLog.toArray(),
    ]);
    const madeAt = new Date().toISOString();
    const backup: Backup = { madeAt, sites, receipts, materials, issueLog };
    return {
      madeAt,
      slips: receipts.length,
      file: JSON.stringify({ app: BACKUP_APP, format: BACKUP_FORMAT, ...backup }),
    };
  });
}

export const markBackedUp = (madeAt: string) => setMeta('lastBackupAt', madeAt);

export async function getBackupStatus() {
  const [last, changedAt] = await Promise.all([getMeta('lastBackupAt'), getMeta('changedAt')]);
  return { last, hasUnsaved: changedAt !== undefined && (!last || changedAt > last) };
}

/** How many slips of a backup are new to this device. */
export async function countNewSlips(backup: Backup): Promise<number> {
  const known = await db.receipts.bulkGet(backup.receipts.map((receipt) => receipt.id));
  return known.filter((receipt) => receipt === undefined).length;
}

const byTime = (a: IssueChange, b: IssueChange) =>
  a.at.localeCompare(b.at) || a.id.localeCompare(b.id);

/**
 * Adds a backup to what is on this device. Nothing is deleted, and adding the same file again
 * changes nothing. When both sides have a slip, the latest change of each issued quantity wins.
 */
export async function addBackup(backup: Backup): Promise<void> {
  await db.transaction('rw', [...backupTables, db.meta], async () => {
    // Two devices may each have created the same site, so sites are matched by name as well.
    const siteIds = new Map<string, string>();
    for (const site of backup.sites) {
      const known =
        (await db.sites.get(site.id)) ?? (await db.sites.get({ nameKey: site.nameKey }));
      if (!known) await db.sites.add(site);
      siteIds.set(site.id, known?.id ?? site.id);
    }

    const knownMaterials = await db.materials.bulkGet(backup.materials.map(({ key }) => key));
    await db.materials.bulkAdd(backup.materials.filter((_, index) => !knownMaterials[index]));
    await db.issueLog.bulkPut(backup.issueLog);

    const clashes: string[] = [];
    for (const incoming of backup.receipts) {
      const known = await db.receipts.get(incoming.id);
      if (known) {
        await db.receipts.put(await withLatestIssued(known));
        continue;
      }
      const receipt = { ...incoming, siteId: siteIds.get(incoming.siteId) ?? incoming.siteId };
      const { siteId, mrlKey } = receipt;
      if ((await db.receipts.where({ siteId, mrlKey }).count()) > 0) clashes.push(receipt.mrlNo);
      else await db.receipts.add(receipt);
    }
    if (clashes.length > 0) {
      const shown = clashes.slice(0, 5).join(', ');
      const more = clashes.length > 5 ? ` and ${clashes.length - 5} more` : '';
      throw new UserError(
        `The file has different slips with MRL numbers that this device already uses at the same site: ${shown}${more}. Nothing was changed.`,
      );
    }
    await setMeta('changedAt', new Date().toISOString());
  });
}

async function withLatestIssued(receipt: Receipt): Promise<Receipt> {
  const items = [];
  for (const item of receipt.items) {
    const changes = await db.issueLog.where({ itemId: item.id }).toArray();
    const latest = changes.sort(byTime).at(-1);
    items.push(latest ? { ...item, issued: Math.min(latest.newQty, item.received) } : item);
  }
  return { ...receipt, items };
}
