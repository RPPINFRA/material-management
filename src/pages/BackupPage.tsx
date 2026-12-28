import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link } from 'react-router';
import { addBackup, countNewSlips, makeBackup } from '../data/backup';
import { parseBackup, type Backup } from '../data/backupFormat';
import { getBackupStatus, markBackedUp } from '../data/backupStatus';
import { messageOf } from '../data/errors';
import { countSlips, formatDateTime } from '../lib/format';

function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const fileName = (madeAt: string) => `mrl-backup-${madeAt.slice(0, 16).replaceAll(':', '')}.json`;

export function BackupPage() {
  const status = useLiveQuery(getBackupStatus);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const [chosen, setChosen] = useState<{ backup: Backup; newSlips: number }>();

  /** Runs one step at a time and shows how it went. */
  async function run(step: () => Promise<string | undefined>, fallback: string) {
    setBusy(true);
    setResult(undefined);
    try {
      const message = await step();
      if (message) setResult({ ok: true, message });
    } catch (error) {
      setResult({ ok: false, message: messageOf(error, fallback) });
    }
    setBusy(false);
  }

  const save = () =>
    run(async () => {
      const { file, madeAt, slips } = await makeBackup();
      const name = fileName(madeAt);
      download(name, file);
      await markBackedUp(madeAt);
      return `Saved ${name} with ${countSlips(slips)}. Look for it in your downloads and copy it to another device.`;
    }, 'The backup could not be made. Close the app and open it again.');

  const open = (file: File) =>
    run(async () => {
      setChosen(undefined);
      const backup = parseBackup(await file.text());
      setChosen({ backup, newSlips: await countNewSlips(backup) });
      return undefined;
    }, 'The file could not be read. Nothing was changed.');

  const add = ({ backup, newSlips }: { backup: Backup; newSlips: number }) =>
    run(async () => {
      await addBackup(backup);
      setChosen(undefined);
      return `Added ${countSlips(newSlips)} from the backup made ${formatDateTime(backup.madeAt)}.`;
    }, 'This device could not store the backup. Nothing was changed. Free some space and try again.');

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Backups</h1>
        <Link to="/admin">Back to the dashboard</Link>
      </div>
      {result && (
        <p
          role={result.ok ? 'status' : 'alert'}
          className={`font-semibold ${result.ok ? 'text-good' : 'text-bad'}`}
        >
          {result.message}
        </p>
      )}
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <section className="grid justify-items-start gap-3">
          <h2>Save a backup</h2>
          <p className="max-w-prose text-soft">
            Puts all sites, slips and issued quantities in one file. Anyone who has the file can
            read it, so keep it in a safe place. Logins are not in it.
          </p>
          <button
            type="button"
            className="btn btn-main"
            disabled={busy}
            onClick={() => void save()}
          >
            Save backup file
          </button>
          {status && (
            <p className="text-soft">
              {status.last
                ? `Last backup made ${formatDateTime(status.last)}.`
                : 'No backup made on this device yet.'}
              {status.last && status.hasUnsaved && ' There is newer work since then.'}
            </p>
          )}
        </section>
        <section className="grid justify-items-start gap-3">
          <h2>Add a backup</h2>
          <p className="max-w-prose text-soft">
            Adds the slips of a backup file to this device. Nothing here is deleted, so you can add
            the files of several devices to see every site together. Files from the older version of
            this app work too.
          </p>
          <label className="block w-full text-sm font-semibold">
            Backup file
            <input
              className="input"
              type="file"
              accept=".json,application/json"
              disabled={busy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) void open(file);
              }}
            />
          </label>
          {chosen && (
            <div className="grid w-full justify-items-start gap-3 rounded-lg border-2 border-link p-4">
              <p>
                This backup was made {formatDateTime(chosen.backup.madeAt)} and has{' '}
                {countSlips(chosen.backup.receipts.length)}. {countSlips(chosen.newSlips)} will be
                new on this device.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  className="btn btn-main"
                  disabled={busy}
                  onClick={() => void add(chosen)}
                >
                  Add to this device
                </button>
                <button type="button" className="btn" onClick={() => setChosen(undefined)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
