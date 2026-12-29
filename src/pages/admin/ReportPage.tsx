import { useLiveQuery } from 'dexie-react-hooks';
import type { ChangeEvent, ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { listSites, listUsers } from '../../data/accounts';
import { listIssueChanges, listReceipts } from '../../data/receipts';
import type { IssueChange, Site } from '../../data/types';
import { filterLines, NO_FILTER, toLines, type Filter, type Line } from '../../lib/report';
import { FirstSteps } from './FirstSteps';

export interface ReportData {
  lines: Line[];
  changes: IssueChange[];
}

export function ReportPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children: (data: ReportData) => ReactNode;
}) {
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
  if (!data) return <p>Opening the slips…</p>;
  const { sites, users, changes, lines } = data;

  const filter: Filter = {
    words: params.get('words') ?? '',
    siteId: params.get('siteId') ?? '',
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
  };
  const setFilter = (next: Filter) =>
    setParams(
      Object.entries(next).filter(([, value]) => value !== ''),
      {
        replace: true,
        preventScrollReset: true,
      },
    );
  const found = filterLines(lines, filter);

  return (
    <>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-5 sm:mb-8">
        <h1>{title}</h1>
        {intro}
      </div>
      {lines.length === 0 ? (
        <FirstSteps
          hasSite={sites.length > 0}
          hasSiteLogin={users.some((user) => user.siteId !== null)}
        />
      ) : (
        <>
          <Filters filter={filter} sites={sites} onChange={setFilter} />
          {found.length > 0 ? (
            children({ lines: found, changes })
          ) : (
            <p className="text-soft">Nothing matches these filters.</p>
          )}
        </>
      )}
    </>
  );
}

interface FiltersProps {
  filter: Filter;
  sites: Site[];
  onChange: (filter: Filter) => void;
}

function Filters({ filter, sites, onChange }: FiltersProps) {
  const bind = (name: keyof Filter) => ({
    value: filter[name],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      onChange({ ...filter, [name]: event.target.value }),
  });
  return (
    <search className="glass grid grid-cols-2 items-stretch gap-1 rounded-3xl p-1.5 lg:flex">
      <label className="segment col-span-2 lg:flex-2">
        <span>Search</span>
        <input
          type="search"
          autoComplete="off"
          placeholder="Material, supplier, bill, PO or MRL number"
          {...bind('words')}
        />
      </label>
      <label className="segment col-span-2 lg:flex-1">
        <span>Site</span>
        <select {...bind('siteId')}>
          <option value="">All sites</option>
          {sites.map((site) => (
            <option key={site.id} value={site.id}>
              {site.name}
            </option>
          ))}
        </select>
      </label>
      <label className="segment lg:flex-1">
        <span>Received from</span>
        <input type="date" max={filter.to || undefined} {...bind('from')} />
      </label>
      <label className="segment lg:flex-1">
        <span>Received to</span>
        <input type="date" min={filter.from || undefined} {...bind('to')} />
      </label>
      {Object.values(filter).some(Boolean) && (
        <button
          type="button"
          className="btn col-span-2 rounded-2xl"
          onClick={() => onChange(NO_FILTER)}
        >
          Clear filters
        </button>
      )}
    </search>
  );
}
