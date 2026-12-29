import { useLiveQuery } from 'dexie-react-hooks';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { DateRangeFilter } from '../../components/DateRangeFilter';
import { FilterSortDropdown } from '../../components/opensource-ui/filter-sort-dropdown';
import { SearchInput } from '../../components/opensource-ui/search-input';
import { listSites, listUsers } from '../../data/accounts';
import { listIssueChanges, listReceipts } from '../../data/receipts';
import type { IssueChange, Site } from '../../data/types';
import { filterLines, NO_FILTER, toLines, type Filter, type Line } from '../../lib/report';
import { FirstSteps } from './FirstSteps';

export interface ReportData {
  lines: Line[];
  changes: IssueChange[];
}

interface ReportPageProps {
  title?: string;
  intro?: ReactNode;
  children: (data: ReportData) => ReactNode;
}

export function ReportPage({ title, intro, children }: ReportPageProps) {
  const [params, setParams] = useSearchParams();
  const data = useLiveQuery(async () => {
    const [sites, users, receipts, changes] = await Promise.all([
      listSites(),
      listUsers(),
      listReceipts(),
      listIssueChanges(),
    ]);
    return { sites, users, changes, lines: toLines(receipts, sites) };
  });
  if (!data) return <p className="text-sm text-neutral-500">Opening the slips…</p>;
  const { sites, users, changes, lines } = data;

  const filter: Filter = {
    words: params.get('words') ?? '',
    siteIds: params.getAll('site'),
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
  };
  const setFilter = ({ words, siteIds, from, to }: Filter) =>
    setParams(
      [
        ['words', words],
        ...siteIds.map((id): [string, string] => ['site', id]),
        ['from', from],
        ['to', to],
      ].filter((pair): pair is [string, string] => pair[1] !== ''),
      { replace: true, preventScrollReset: true },
    );
  const found = filterLines(lines, filter);

  if (lines.length === 0) {
    return (
      <FirstSteps
        hasSite={sites.length > 0}
        hasSiteLogin={users.some((user) => user.siteId !== null)}
      />
    );
  }
  return (
    <>
      {intro}
      {title && <h1>{title}</h1>}
      <Filters filter={filter} sites={sites} onChange={setFilter} />
      {found.length > 0 ? (
        children({ lines: found, changes })
      ) : (
        <p className="text-sm text-neutral-500">
          Nothing matches these filters.{' '}
          <button
            type="button"
            className="link cursor-pointer"
            onClick={() => setFilter(NO_FILTER)}
          >
            Clear filters
          </button>
        </p>
      )}
    </>
  );
}

const SITES_IN_ROW = 3;
const PHONE = '(max-width: 47.99rem)';
const isPhone = () => window.matchMedia?.(PHONE).matches ?? false;

interface FiltersProps {
  filter: Filter;
  sites: Site[];
  onChange: (filter: Filter) => void;
}

function Filters({ filter, sites, onChange }: FiltersProps) {
  const options = sites.map(({ id, name }) => ({ id, label: name }));
  const inRow = isPhone() ? 1 : SITES_IN_ROW;
  return (
    <search className="flex flex-wrap items-center gap-2.5">
      <SearchInput
        label="Search"
        aria-label="Search"
        placeholder="Material, supplier, bill, PO or MRL number"
        containerClassName="min-w-60 max-w-none flex-1"
        value={filter.words}
        onChange={(words) => onChange({ ...filter, words })}
        onClear={() => onChange({ ...filter, words: '' })}
      />
      {sites.length > 1 && (
        <FilterSortDropdown
          aria-label="Sites"
          allLabel="All sites"
          primaryFilters={options.slice(0, inRow)}
          moreFilters={options.slice(inRow)}
          moreLabel="More sites"
          value={filter.siteIds}
          onValueChange={(siteIds) => onChange({ ...filter, siteIds })}
        />
      )}
      <DateRangeFilter
        from={filter.from}
        to={filter.to}
        onChange={(from, to) => onChange({ ...filter, from, to })}
      />
    </search>
  );
}
