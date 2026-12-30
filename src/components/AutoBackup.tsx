import { useEffect } from 'react';
import {
  askFolderPermission,
  getBackupPlan,
  getFolderPermission,
  saveIfDue,
} from '../data/backupFolder';

const CHECK_EVERY_MS = 60_000;

const oneAtATime = (step: () => Promise<void>) =>
  navigator.locks
    ? navigator.locks.request('auto-backup', { ifAvailable: true }, (lock) =>
        lock ? step() : undefined,
      )
    : step();

export function AutoBackup() {
  useEffect(() => {
    const check = () => void oneAtATime(saveIfDue).catch(() => undefined);
    const askAgain = async () => {
      const plan = await getBackupPlan();
      if (!plan || (await getFolderPermission(plan)) !== 'prompt') return;
      if ((await askFolderPermission(plan)) === 'granted') check();
    };
    const onFirstPress = () => void askAgain().catch(() => undefined);
    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    document.addEventListener('visibilitychange', check);
    document.addEventListener('pointerup', onFirstPress, { once: true });
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      document.removeEventListener('pointerup', onFirstPress);
    };
  }, []);
  return null;
}
