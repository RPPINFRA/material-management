import { getMeta, setMeta } from './db';

export const markBackedUp = (madeAt: string) => setMeta('lastBackupAt', madeAt);

/** When this device was last backed up, and whether anything changed since. */
export async function getBackupStatus() {
  const [last, changedAt] = await Promise.all([getMeta('lastBackupAt'), getMeta('changedAt')]);
  return { last, hasUnsaved: changedAt !== undefined && (!last || changedAt > last) };
}
