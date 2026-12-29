import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { FileUploadFieldInput } from '../../components/opensource-ui/file-upload-field-input';
import { addBackup, compareBackup, makeBackup } from '../../data/backup';
import { parseBackup, type Backup } from '../../data/backupFormat';
import { getBackupStatus, markBackedUp } from '../../data/backupStatus';
import { messageOf } from '../../data/errors';
import { download } from '../../lib/download';
import { countSlips, formatDateTime } from '../../lib/format';

interface Chosen {
  backup: Backup;
  newSlips: number;
  correctedSlips: number;
}

const MAX_FILE_BYTES = 50 * 1024 * 1024;

const fileName = (madeAt: string) => `mrl-backup-${madeAt.slice(0, 16).replaceAll(':', '')}.json`;

export function BackupPage() {
  const status = useLiveQuery(getBackupStatus);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const [uploads, setUploads] = useState(0);
  const [chosen, setChosen] = useState<Chosen>();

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
      download(name, file, 'application/json');
      await markBackedUp(madeAt);
      return `Saved ${name} with ${countSlips(slips)}. Look for it in your downloads and copy it to another device.`;
    }, 'The backup could not be made. Close the app and open it again.');

  const open = (file: File) =>
    run(async () => {
      setChosen(undefined);
      const backup = parseBackup(await file.text());
      setChosen({ backup, ...(await compareBackup(backup)) });
      return undefined;
    }, 'The file could not be read. Nothing was changed.');

  const add = ({ backup, newSlips, correctedSlips }: Chosen) =>
    run(async () => {
      await addBackup(backup);
      setChosen(undefined);
      setUploads((count) => count + 1);
      const corrected = correctedSlips > 0 ? ` and updated ${countSlips(correctedSlips)}` : '';
      return `Added ${countSlips(newSlips)}${corrected} from the backup made ${formatDateTime(backup.madeAt)}.`;
    }, 'This device could not store the backup. Nothing was changed. Free some space and try again.');

  return (
    <>
      <h1>Backups</h1>
      {result && (
        <p
          role={result.ok ? 'status' : 'alert'}
          className={`w-fit rounded-[12px] px-4 py-2.5 text-body font-medium ${result.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}
        >
          {result.message}
        </p>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        <section
          data-tour="backup"
          className="surface grid content-start justify-items-start gap-4"
        >
          <h2>Save a backup</h2>
          <p className="max-w-prose text-sm leading-relaxed text-neutral-600">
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
            <p className="text-sm text-neutral-500">
              {status.last
                ? `Last backup made ${formatDateTime(status.last)}.`
                : 'No backup made on this device yet.'}
              {status.last && status.hasUnsaved && ' There is newer work since then.'}
            </p>
          )}
        </section>
        <section className="surface grid content-start justify-items-start gap-4">
          <h2>Add a backup</h2>
          <p className="max-w-prose text-sm leading-relaxed text-neutral-600">
            Adds the slips of a backup file to this device. Nothing here is deleted, so you can add
            the files of several devices to see every site together. Files from the older version of
            this app work too.
          </p>
          <FileUploadFieldInput
            key={uploads}
            label="Backup file"
            dropLabel="Drop the file or click to choose it"
            accept=".json"
            maxSizeBytes={MAX_FILE_BYTES}
            disabled={busy}
            containerClassName="max-w-none"
            onFilesChange={([file]) => {
              if (file) void open(file);
              else setChosen(undefined);
            }}
          />
          {chosen && (
            <div className="grid w-full justify-items-start gap-3 rounded-2xl bg-field p-5 text-sm">
              <p>
                This backup was made {formatDateTime(chosen.backup.madeAt)} and has{' '}
                {countSlips(chosen.backup.receipts.length)}. {countSlips(chosen.newSlips)} will be
                new on this device.
                {chosen.correctedSlips > 0 &&
                  ` ${countSlips(chosen.correctedSlips)} will be updated with later corrections.`}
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
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setChosen(undefined);
                    setUploads(uploads + 1);
                  }}
                >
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
