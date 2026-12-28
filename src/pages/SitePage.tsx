import { useLiveQuery } from 'dexie-react-hooks';
import { useId, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Field } from '../components/Field';
import { messageOf } from '../data/errors';
import { listReceipts, setIssued } from '../data/receipts';
import type { SiteProfile } from '../data/types';
import { formatDate, formatMrlNo, formatPaise, formatQty, formatRate } from '../lib/format';
import { filterLines, NO_FILTER, toLines, type Line } from '../lib/report';
import { useSiteProfile } from '../session';

const PAGE_SIZE = 50;

export function SitePage() {
  const profile = useSiteProfile();
  const { site } = profile;
  const saved = (useLocation().state as { saved?: string } | null)?.saved;
  const [words, setWords] = useState('');
  const [shown, setShown] = useState(PAGE_SIZE);
  const receipts = useLiveQuery(() => listReceipts(site.id), [site.id]);

  const lines = filterLines(toLines(receipts ?? [], [site]), { ...NO_FILTER, words });
  const slips = [...Map.groupBy(lines, (line) => line.receipt.id).values()];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>{site.name}</h1>
        <Link className="btn btn-main" to="/site/new">
          Add received material
        </Link>
      </div>
      {saved && (
        <p role="status" className="font-semibold text-good">
          Saved as {formatMrlNo(saved)}
        </p>
      )}
      {!receipts && <p>Opening the slips…</p>}
      {receipts?.length === 0 && (
        <p className="text-soft">No material entered yet. Slips show here once you save them.</p>
      )}
      {!!receipts?.length && (
        <div className="max-w-md">
          <Field
            label="Search"
            type="search"
            placeholder="Material, supplier, bill, PO or MRL number"
            value={words}
            onChange={(event) => setWords(event.target.value)}
          />
        </div>
      )}
      {!!receipts?.length && slips.length === 0 && (
        <p className="text-soft">No slip matches this search.</p>
      )}
      {slips.slice(0, shown).map((slip) => (
        <Slip key={slip[0]!.receipt.id} lines={slip} profile={profile} />
      ))}
      {slips.length > shown && (
        <button
          type="button"
          className="btn justify-self-start"
          onClick={() => setShown(shown + PAGE_SIZE)}
        >
          Show more of {formatQty(slips.length)} slips
        </button>
      )}
    </>
  );
}

function Slip({ lines, profile }: { lines: Line[]; profile: SiteProfile }) {
  const headingId = useId();
  const { receipt } = lines[0]!;
  return (
    <section className="table-box" aria-labelledby={headingId}>
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-0.5 bg-band px-3 py-2.5">
        <h2 id={headingId} className="text-lg">
          {formatMrlNo(receipt.mrlNo)}
        </h2>
        <span>{formatDate(receipt.receivedDate)}</span>
        <span>{receipt.supplier}</span>
        <span className="text-soft">Bill {receipt.billNo}</span>
        <span className="text-soft">PO {receipt.poNo}</span>
      </div>
      <table className="table">
        <thead>
          <tr>
            <th className="w-full">Material</th>
            <th className="num">Received</th>
            <th className="num">Issued</th>
            <th className="num">Stock</th>
            <th className="num max-sm:hidden">Rate ₹</th>
            <th className="num max-sm:hidden">Value ₹</th>
          </tr>
        </thead>
        <tbody>
          {lines.map(({ item, stock, value }) => (
            <tr key={item.id}>
              <td className="whitespace-normal!">{item.material}</td>
              <td className="num">
                {formatQty(item.received)} {item.unit}
              </td>
              <td className="num">
                <IssuedInput
                  label={`Issued, ${item.material}, ${formatMrlNo(receipt.mrlNo)}`}
                  issued={item.issued}
                  max={item.received}
                  onSave={(expected, quantity) =>
                    setIssued(profile, receipt.id, item.id, expected, quantity)
                  }
                />
              </td>
              <td className="num font-semibold">{formatQty(stock)}</td>
              <td className="num max-sm:hidden">{formatRate(item.rate)}</td>
              <td className="num max-sm:hidden">{formatPaise(value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

interface IssuedInputProps {
  label: string;
  issued: number;
  max: number;
  onSave: (expected: number, quantity: number) => Promise<void>;
}

/** Saves when the person leaves the box or presses Enter. Escape undoes the typing. */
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
        className="input mt-0 ml-auto w-17 sm:w-22 text-right"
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
          className="mt-1 ml-auto max-w-44 text-sm font-semibold whitespace-normal text-bad"
        >
          {error}
        </p>
      )}
    </>
  );
}
