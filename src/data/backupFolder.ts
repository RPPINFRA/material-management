import { makeBackup } from './backup';
import { getBackupStatus, markBackedUp } from './backupStatus';
import { db, type BackupEvery, type BackupPlan } from './db';
import { UserError } from './errors';

const HOUR_MS = 60 * 60 * 1000;
const EVERY_MS: Record<BackupEvery, number> = {
  hour: HOUR_MS,
  day: 24 * HOUR_MS,
  week: 7 * 24 * HOUR_MS,
};
const CAN_WRITE = { mode: 'readwrite' } as const;

export const canUseFolder = () => typeof window.showDirectoryPicker === 'function';

export const getBackupPlan = () => db.folders.get('backup');

export const backupFileName = (madeAt: string) => {
  const local = new Date(madeAt).toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' });
  return `rpp-materials-backup-${local.slice(0, 16).replace(' ', '-').replace(':', '')}.json`;
};

export function isBackupDue(
  { every, savedAt }: Pick<BackupPlan, 'every' | 'savedAt'>,
  hasUnsaved: boolean,
  now: number,
): boolean {
  if (!hasUnsaved) return false;
  return !savedAt || now - Date.parse(savedAt) >= EVERY_MS[every];
}

export async function chooseBackupFolder(every: BackupEvery): Promise<string | undefined> {
  let folder: FileSystemDirectoryHandle;
  try {
    folder = await window.showDirectoryPicker!({
      ...CAN_WRITE,
      id: 'backups',
      startIn: 'documents',
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return undefined;
    throw new UserError('This browser did not allow a folder. Open the app in Chrome or Edge.');
  }
  await db.folders.put({ key: 'backup', folder, every, savedAt: '' });
  await saveToFolder();
  return folder.name;
}

export const setBackupEvery = (every: BackupEvery) => db.folders.update('backup', { every });
export const forgetBackupFolder = () => db.folders.delete('backup');

export async function getFolderPermission(plan: BackupPlan): Promise<PermissionState> {
  return (await plan.folder.queryPermission?.(CAN_WRITE)) ?? 'granted';
}

export async function askFolderPermission(plan: BackupPlan): Promise<PermissionState> {
  return (await plan.folder.requestPermission?.(CAN_WRITE)) ?? 'granted';
}

export async function saveToFolder() {
  const plan = await getBackupPlan();
  if (!plan) throw new UserError('Choose a backup folder first.');
  const { file, madeAt, slips } = await makeBackup();
  const name = backupFileName(madeAt);
  try {
    const target = await plan.folder.getFileHandle(name, { create: true });
    const writer = await target.createWritable();
    await writer.write(file);
    await writer.close();
  } catch {
    throw new UserError(
      `The folder “${plan.folder.name}” could not be used. It may be moved, full or not allowed. Choose it again.`,
    );
  }
  await db.folders.update('backup', { savedAt: madeAt });
  await markBackedUp(madeAt);
  return { name, slips, folder: plan.folder.name };
}

export async function saveIfDue(): Promise<void> {
  const [plan, status] = await Promise.all([getBackupPlan(), getBackupStatus()]);
  if (!plan || !isBackupDue(plan, status.hasUnsaved, Date.now())) return;
  if ((await getFolderPermission(plan)) === 'granted') await saveToFolder();
}
