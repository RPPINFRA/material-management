import { useLiveQuery } from 'dexie-react-hooks';
import { useId, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { SearchInput } from '../components/opensource-ui/search-input';
import { SlipsTable } from '../components/SlipsTable';
import { messageOf } from '../data/errors';
import { listReceipts, setIssued } from '../data/receipts';
import { formatMrlNo } from '../lib/format';
import { filterLines, groupBySlip, NO_FILTER, toLines } from '../lib/report';
import { useSiteProfile } from '../session';

export function SitePage() {
  const profile = useSiteProfile();
  const { site } = profile;
  const saved = (useLocation().state as { saved?: string } | null)?.saved;
  const [params, setParams] = useSearchParams();
  const words = params.get('words') ?? '';
  const setWords = (next: string) =>
    setParams(next ? { words: next } : {}, { replace: true, preventScrollReset: true });
  const receipts = useLiveQuery(() => listReceipts(site.id), [site.id]);
  const slips = groupBySlip(filterLines(toLines(receipts ?? [], [site]), { ...NO_FILTER, words }));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1>{site.name}</h1>
        <Link className="btn btn-main" to="/site/new">
          Add received material
        </Link>
      </div>
      {saved && (
        <p
          role="status"
          className="w-fit rounded-[12px] bg-emerald-50 px-4 py-2.5 text-body font-medium text-emerald-800"
        >
          Saved as {formatMrlNo(saved)}
        </p>
      )}
      {!receipts && <p className="text-sm text-neutral-500">Opening the slips…</p>}
      {receipts?.length === 0 && (
        <p className="text-sm text-neutral-500">
          No material entered yet. Slips show here once you save them.
        </p>
      )}
      {!!receipts?.length && (
        <>
          <SearchInput
            label="Search"
            aria-label="Search"
            placeholder="Material, supplier, bill, PO or MRL number"
            containerClassName="on-page max-w-xl"
            value={words}
            onChange={setWords}
            onClear={() => setWords('')}
          />
          {slips.length === 0 ? (
            <p className="text-sm text-neutral-500">No slip matches this search.</p>
          ) : (
            <SlipsTable
              slips={slips}
              renderIssued={({ item, receipt }) => (
                <IssuedInput
                  label={`Issued, ${item.material}, ${formatMrlNo(receipt.mrlNo)}`}
                  issued={item.issued}
                  max={item.received}
                  onSave={(expected, quantity) =>
                    setIssued(profile, receipt.id, item.id, expected, quantity)
                  }
                />
              )}
            />
          )}
        </>
      )}
    </>
  );
}

interface IssuedInputProps {
  label: string;
  issued: number;
  max: number;
  onSave: (expected: number, quantity: number) => Promise<void>;
}

function IssuedInput({ label, issued, max, onSave }: IssuedInputProps) {
  const errorId = useId();
  const [edit, setEdit] = useState<{ text: string; expected: number }>();
  const [error, setError] = useState<string>();

  async function save() {
    if (!edit) return;
    const quantity = edit.text === '' ? NaN : Number(edit.text);
    try {
      await onSave(edit.expected, quantity);
      setError(undefined);
    } catch (problem) {
      setError(messageOf(problem, 'This device could not store the change. Free some space.'));
    }
    setEdit(undefined);
  }

  return (
    <>
      <input
        className="-mb-1.5 h-9 w-full max-w-28 rounded-[10px] bg-field px-3 figures text-body outline-none hover:bg-field-hover focus:bg-white focus:shadow-[0_0_0_1.5px_var(--color-neutral-900)] aria-invalid:bg-red-50"
        type="number"
        inputMode="decimal"
        min="0"
        max={max}
        step="0.001"
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        value={edit?.text ?? issued}
        onChange={(event) => {
          setEdit({ text: event.target.value, expected: edit?.expected ?? issued });
          setError(undefined);
        }}
        onBlur={() => void save()}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
          if (event.key === 'Escape') setEdit(undefined);
        }}
      />
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-3 max-w-44 text-xs font-medium whitespace-normal text-red-600"
        >
          {error}
        </p>
      )}
    </>
  );
}
