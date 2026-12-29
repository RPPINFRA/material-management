import { BACKUP_APP, BACKUP_FORMAT, type Backup } from './backupFormat';
import { db, setMeta } from './db';
import { UserError } from './errors';
import type { IssueChange, Receipt } from './types';

const backupTables = [db.sites, db.receipts, db.materials, db.issueLog];

export async function makeBackup() {
  return db.transaction('r', backupTables, async () => {
    const [sites, receipts, materials, issueLog] = await Promise.all([
      db.sites.toArray(),
      db.receipts.toArray(),
      db.materials.toArray(),
      db.issueLog.toArray(),
    ]);
    const madeAt = new Date().toISOString();
    const itemIds = new Set(receipts.flatMap(({ items }) => items.map(({ id }) => id)));
    const backup: Backup = {
      madeAt,
      sites,
      receipts,
      materials,
      issueLog: issueLog.filter(({ itemId }) => itemIds.has(itemId)),
    };
    return {
      madeAt,
      slips: receipts.length,
      file: JSON.stringify({ app: BACKUP_APP, format: BACKUP_FORMAT, ...backup }),
    };
  });
}

const lastChange = ({ history }: Receipt) => history.at(-1)?.at ?? '';

export async function compareBackup({ receipts }: Backup) {
  const known = await db.receipts.bulkGet(receipts.map(({ id }) => id));
  const isCorrected = (receipt: Receipt, index: number) => {
    const here = known[index];
    return here !== undefined && lastChange(receipt) > lastChange(here);
  };
  return {
    newSlips: known.filter((receipt) => receipt === undefined).length,
    correctedSlips: receipts.filter(isCorrected).length,
  };
}

const byTime = (a: IssueChange, b: IssueChange) =>
  a.at.localeCompare(b.at) || a.id.localeCompare(b.id);

export async function addBackup(backup: Backup): Promise<void> {
  await db.transaction('rw', [...backupTables, db.meta], async () => {
    const siteIds = new Map<string, string>();
    for (const site of backup.sites) {
      const known =
        (await db.sites.get(site.id)) ?? (await db.sites.get({ nameKey: site.nameKey }));
      if (!known) await db.sites.add(site);
      siteIds.set(site.id, known?.id ?? site.id);
    }

    const knownMaterials = await db.materials.bulkGet(backup.materials.map(({ key }) => key));
    await db.materials.bulkPut(
      backup.materials.flatMap((material, index) => {
        const here = knownMaterials[index];
        if (!here) return [material];
        const { limits, limitsAt } = material;
        return limitsAt > here.limitsAt ? [{ ...here, limits, limitsAt }] : [];
      }),
    );
    await db.issueLog.bulkPut(backup.issueLog);

    const clashes: string[] = [];
    for (const incoming of backup.receipts) {
      const known = await db.receipts.get(incoming.id);
      const siteId = known?.siteId ?? siteIds.get(incoming.siteId) ?? incoming.siteId;
      const receipt = known ? combine(known, { ...incoming, siteId }) : { ...incoming, siteId };
      const other = await db.receipts.where({ siteId, mrlKey: receipt.mrlKey }).first();
      if (other && other.id !== receipt.id) clashes.push(receipt.mrlNo);
      else await db.receipts.put(await withLatestIssued(receipt));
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

function combine(known: Receipt, incoming: Receipt): Receipt {
  const history = [...known.history];
  for (const change of incoming.history) {
    if (!history.some(({ id }) => id === change.id)) history.push(change);
  }
  history.sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  return { ...(lastChange(incoming) > lastChange(known) ? incoming : known), history };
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
