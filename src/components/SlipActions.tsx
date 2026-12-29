import { useState, type SubmitEvent } from 'react';
import { Link } from 'react-router';
import { cancelReceipt, restoreReceipt } from '../data/corrections';
import { messageOf } from '../data/errors';
import type { Receipt, SiteProfile } from '../data/types';
import { formatMrlNo } from '../lib/format';
import { Field } from './Field';

export function SlipActions({ profile, receipt }: { profile: SiteProfile; receipt: Receipt }) {
  const [isCancelling, setIsCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>();
  const name = formatMrlNo(receipt.mrlNo);

  async function run(step: () => Promise<void>) {
    try {
      await step();
      setIsCancelling(false);
      setReason('');
      setError(undefined);
    } catch (problem) {
      setError(messageOf(problem, 'This device could not store the change. Free some space.'));
    }
  }

  if (isCancelling) {
    return (
      <form
        className="grid w-full max-w-md gap-3 rounded-[14px] bg-white p-4"
        noValidate
        onSubmit={(event: SubmitEvent<HTMLFormElement>) => {
          event.preventDefault();
          void run(() => cancelReceipt(profile, receipt, reason));
        }}
      >
        <Field
          label={`Why is ${name} cancelled?`}
          maxLength={200}
          autoFocus
          value={reason}
          error={error}
          onChange={(event) => setReason(event.target.value)}
        />
        <p className="text-xs text-neutral-500">
          It leaves every total, but stays in the list with your reason. You can restore it later.
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-main">Cancel this slip</button>
          <button
            type="button"
            className="btn h-11"
            onClick={() => {
              setIsCancelling(false);
              setError(undefined);
            }}
          >
            Keep it
          </button>
        </div>
      </form>
    );
  }
  return (
    <>
      {receipt.cancelled ? (
        <button
          type="button"
          className="btn"
          onClick={() => void run(() => restoreReceipt(profile, receipt))}
        >
          Restore this slip
        </button>
      ) : (
        <>
          <Link className="btn" to={`/site/edit/${receipt.id}`} data-tour="correct">
            Correct
          </Link>
          <button type="button" className="btn" onClick={() => setIsCancelling(true)}>
            Cancel slip
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </>
  );
}
