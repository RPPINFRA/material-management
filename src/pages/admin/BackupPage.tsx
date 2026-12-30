import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { FileUploadFieldInput } from '../../components/opensource-ui/file-upload-field-input';
import { SegmentTabs } from '../../components/opensource-ui/segment-tabs';
import { addBackup, compareBackup, makeBackup } from '../../data/backup';
import {
  askFolderPermission,
  backupFileName,
  canUseFolder,
  chooseBackupFolder,
  forgetBackupFolder,
  getBackupPlan,
  getFolderPermission,
  saveToFolder,
  setBackupEvery,
} from '../../data/backupFolder';
import { parseBackup, type Backup } from '../../data/backupFormat';
import { getBackupStatus, markBackedUp } from '../../data/backupStatus';
import type { BackupEvery } from '../../data/db';
import { messageOf } from '../../data/errors';
import { download } from '../../lib/download';
import { countSlips, formatDateTime } from '../../lib/format';

interface Chosen {
  backup: Backup;
  newSlips: number;
  correctedSlips: number;
}

const MAX_FILE_BYTES = 50 * 1024 * 1024;
const EVERY: Record<string, BackupEvery> = {
  'Every hour': 'hour',
  'Every day': 'day',
  'Every week': 'week',
};
const EVERY_LABELS = Object.keys(EVERY);

export function BackupPage() {
  const data = useLiveQuery(async () => {
    const [status, plan] = await Promise.all([getBackupStatus(), getBackupPlan()]);
    return { status, plan };
  });
  const plan = data?.plan;
  const [permission, setPermission] = useState<{ savedAt: string; state: PermissionState }>();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const [uploads, setUploads] = useState(0);
  const [chosen, setChosen] = useState<Chosen>();

  if (plan && permission?.savedAt !== plan.savedAt) {
    setPermission({ savedAt: plan.savedAt, state: 'granted' });
    void getFolderPermission(plan).then((state) => setPermission({ savedAt: plan.savedAt, state }));
  }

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

  const every = EVERY_LABELS.find((label) => EVERY[label] === plan?.every) ?? 'Every day';
  const isPaused = plan !== undefined && permission?.state !== 'granted';

  const chooseFolder = () =>
    run(async () => {
      const name = await chooseBackupFolder(plan?.every ?? 'day');
      return name && `The first backup is saved in “${name}”. The next ones follow by themselves.`;
    }, 'The folder could not be used. Choose another one.');

  const allowAgain = () =>
    run(async () => {
      if (!plan) return undefined;
      const state = await askFolderPermission(plan);
      setPermission({ savedAt: plan.savedAt, state });
      if (state !== 'granted') return undefined;
      const { folder } = await saveToFolder();
      return `Saved in “${folder}”. Automatic backups are running again.`;
    }, 'The folder could not be used. Choose it again.');

  const backUpNow = () =>
    run(async () => {
      if (plan && !isPaused) {
        const { name, slips, folder } = await saveToFolder();
        return `Saved ${name} with ${countSlips(slips)} in “${folder}”.`;
      }
      const { file, madeAt, slips } = await makeBackup();
      const name = backupFileName(madeAt);
      download(name, file, 'application/json');
      await markBackedUp(madeAt);
      return `Saved ${name} with ${countSlips(slips)} in your downloads.`;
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
    }, 'This computer could not store the backup. Nothing was changed. Free some space and try again.');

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
      <section data-tour="backup" className="surface grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
        <div className="grid content-start gap-3">
          <h2 className="text-xl!">Automatic backup on this computer</h2>
          <p className="max-w-prose text-base leading-relaxed text-neutral-700">
            Choose a folder and how often. While the app is open, it saves a new backup file there
            by itself whenever something has changed.
          </p>
          {!canUseFolder() && (
            <p className="rounded-[12px] bg-low px-4 py-3 text-body text-low-text">
              This browser cannot save into a folder by itself. Open the app in Chrome or Edge on a
              computer, or use “Back up now” below.
            </p>
          )}
        </div>
        {canUseFolder() && (
          <div className="grid content-start justify-items-start gap-4">
            {plan ? (
              <>
                <dl className="slip-panel grid w-full gap-1 px-5 py-4">
                  <dt className="text-sm text-neutral-600">Backup folder</dt>
                  <dd className="text-lg font-semibold break-words">{plan.folder.name}</dd>
                  <dd className="text-sm text-neutral-700">
                    {isPaused
                      ? 'Paused, because the browser needs your permission again.'
                      : plan.savedAt && `Last saved ${formatDateTime(plan.savedAt)}`}
                  </dd>
                </dl>
                <SegmentTabs
                  label="How often"
                  value={every}
                  onChange={(label) => void setBackupEvery(EVERY[label] ?? 'day')}
                  options={EVERY_LABELS.map((value) => ({ value }))}
                />
                <div className="flex flex-wrap gap-2.5">
                  {isPaused && (
                    <button
                      type="button"
                      className="btn btn-main"
                      disabled={busy}
                      onClick={() => void allowAgain()}
                    >
                      Allow the folder
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn"
                    disabled={busy}
                    onClick={() => void chooseFolder()}
                  >
                    Change folder
                  </button>
                  <button
                    type="button"
                    className="btn"
                    disabled={busy}
                    onClick={() => void forgetBackupFolder()}
                  >
                    Turn off
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-main"
                disabled={busy}
                onClick={() => void chooseFolder()}
              >
                Choose a folder
              </button>
            )}
          </div>
        )}
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="surface grid content-start justify-items-start gap-4">
          <h2 className="text-xl!">Back up now</h2>
          <p className="max-w-prose text-base leading-relaxed text-neutral-700">
            Saves every site, slip and issued quantity in one file
            {plan && !isPaused ? ` in “${plan.folder.name}”` : ' in your downloads'}. Anyone who has
            the file can read it, so keep it in a safe place. Logins are not in it.
          </p>
          <button
            type="button"
            className="btn btn-main"
            disabled={busy}
            onClick={() => void backUpNow()}
          >
            Back up now
          </button>
          {data && (
            <p className="text-sm text-neutral-600">
              {data.status.last
                ? `Last backup made ${formatDateTime(data.status.last)}.`
                : 'No backup made on this computer yet.'}
            </p>
          )}
        </section>
        <section className="surface grid content-start justify-items-start gap-4">
          <h2 className="text-xl!">Restore from a backup</h2>
          <p className="max-w-prose text-base leading-relaxed text-neutral-700">
            Adds the slips of a backup file from this computer. Nothing that is already here is
            deleted.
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
                new here.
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
                  Restore these slips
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
