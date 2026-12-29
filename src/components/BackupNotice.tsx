import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { getBackupStatus } from '../data/backupStatus';
import { formatDateTime } from '../lib/format';

export function BackupNotice() {
  const status = useLiveQuery(getBackupStatus);
  if (!status?.hasUnsaved) return null;
  return (
    <p
      role="status"
      className="flex items-baseline gap-2.5 rounded-[12px] bg-amber-50 px-4 py-2.5 text-[13px] text-amber-950"
    >
      <span className="size-2 shrink-0 rounded-full bg-issued" aria-hidden="true" />
      <span>
        {status.last
          ? `Some work is newer than the last backup, made ${formatDateTime(status.last)}. `
          : 'There is no backup of this device yet. '}
        Clearing the browser would delete it.{' '}
        <Link className="font-medium underline underline-offset-4" to="/admin/backup">
          Make a backup
        </Link>
      </span>
    </p>
  );
}
