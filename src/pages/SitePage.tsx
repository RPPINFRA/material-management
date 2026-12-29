import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useLocation, useSearchParams } from 'react-router';
import { SearchInput } from '../components/opensource-ui/search-input';
import { QuantityInput } from '../components/QuantityInput';
import { SlipActions } from '../components/SlipActions';
import { SlipsTable } from '../components/SlipsTable';
import { listReceipts, setIssued } from '../data/receipts';
import { formatMrlNo } from '../lib/format';
import {
  filterLines,
  groupBySlip,
  NO_FILTER,
  toCancelledLines,
  toLines,
  type Line,
} from '../lib/report';
import { useSiteProfile } from '../session';

export function SitePage() {
  const profile = useSiteProfile();
  const { site } = profile;
  const done = useLocation().state as { saved?: string; corrected?: string } | null;
  const [params, setParams] = useSearchParams();
  const words = params.get('words') ?? '';
  const setWords = (next: string) =>
    setParams(next ? { words: next } : {}, { replace: true, preventScrollReset: true });
  const receipts = useLiveQuery(() => listReceipts(site.id), [site.id]);
  const search = (lines: Line[]) => groupBySlip(filterLines(lines, { ...NO_FILTER, words }));
  const slips = search(toLines(receipts ?? [], [site]));
  const cancelled = search(toCancelledLines(receipts ?? [], [site]));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1>{site.name}</h1>
        <Link className="btn btn-main" to="/site/new" data-tour="add">
          Add received material
        </Link>
      </div>
      {(done?.saved ?? done?.corrected) && (
        <p
          role="status"
          className="w-fit rounded-[12px] bg-emerald-50 px-4 py-2.5 text-body font-medium text-emerald-800"
        >
          {done?.saved
            ? `Saved as ${formatMrlNo(done.saved)}`
            : `Corrected ${formatMrlNo(done?.corrected ?? '')}`}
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
          {slips.length + cancelled.length === 0 ? (
            <p className="text-sm text-neutral-500">No slip matches this search.</p>
          ) : (
            <SlipsTable
              slips={slips}
              cancelled={cancelled}
              renderActions={({ receipt }) => (
                <SlipActions key={receipt.history.length} profile={profile} receipt={receipt} />
              )}
              renderIssued={({ item, receipt }) => (
                <span data-tour="issued" className="block w-fit">
                  <QuantityInput
                    label={`Issued, ${item.material}, ${formatMrlNo(receipt.mrlNo)}`}
                    value={item.issued}
                    max={item.received}
                    onSave={(quantity = NaN, expected = 0) =>
                      setIssued(profile, receipt.id, item.id, expected, quantity)
                    }
                  />
                </span>
              )}
            />
          )}
        </>
      )}
    </>
  );
}
