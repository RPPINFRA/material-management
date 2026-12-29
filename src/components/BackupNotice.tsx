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
      className="glass flex max-w-md items-baseline gap-3 rounded-3xl px-5 py-3 text-sm"
    >
      <span className="size-2 shrink-0 rounded-full bg-issued" aria-hidden="true" />
      <span>
        {status.last
          ? `Some work is newer than the last backup, made ${formatDateTime(status.last)}. `
          : 'There is no backup of this device yet. '}
        Clearing the browser would delete it. <Link to="/admin/backup">Make a backup</Link>
      </span>
    </p>
  );
}
