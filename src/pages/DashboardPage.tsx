import { useLiveQuery } from 'dexie-react-hooks';
import { useState, type ChangeEvent } from 'react';
import { Link } from 'react-router';
import { BackupNotice } from '../components/BackupNotice';
import { Field } from '../components/Field';
import { listSites } from '../data/accounts';
import { listReceipts } from '../data/receipts';
import type { Site } from '../data/types';
import { countSlips, formatDate, formatPaise, formatQty, formatRate } from '../lib/format';
import {
  filterLines,
  NO_FILTER,
  sumBySite,
  sumLines,
  toLines,
  type Filter,
  type Line,
} from '../lib/report';

const PAGE_SIZE = 200;

export function DashboardPage() {
  const [filter, setFilter] = useState(NO_FILTER);
  const data = useLiveQuery(async () => {
    const [sites, receipts] = await Promise.all([listSites(), listReceipts()]);
    return { sites, lines: toLines(receipts, sites) };
  });

  if (!data) return <p>Opening the dashboard…</p>;
  const { sites, lines } = data;
  const found = filterLines(lines, filter);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Dashboard</h1>
        <div className="flex flex-wrap gap-2.5">
          <Link className="btn" to="/admin/accounts">
            Sites and logins
          </Link>
          <Link className="btn" to="/admin/backup">
            Backups
          </Link>
        </div>
      </div>
      <BackupNotice />
      {lines.length === 0 ? (
        <EmptyDashboard hasSites={sites.length > 0} />
      ) : (
        <>
          <Filters filter={filter} sites={sites} onChange={setFilter} />
          {found.length > 0 ? (
            <>
              <Totals lines={found} />
              <SiteTable lines={found} />
              <LineTable lines={found} />
            </>
          ) : (
            <p className="text-soft">Nothing matches these filters.</p>
          )}
        </>
      )}
    </>
  );
}

function EmptyDashboard({ hasSites }: { hasSites: boolean }) {
  return (
    <div className="grid max-w-prose gap-2">
      <p>
        {hasSites
          ? 'No material entered yet. Sign in with a site login to add the first slip.'
          : 'Start with a site and a login for the people who enter its slips.'}{' '}
        <Link to="/admin/accounts">{hasSites ? 'See the site logins' : 'Add a site'}</Link>
      </p>
      <p>
        To see slips from another device, <Link to="/admin/backup">add its backup file</Link>.
      </p>
    </div>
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
    <search className="fields items-end">
      <Field
        label="Search"
        type="search"
        placeholder="Material, supplier, bill, PO or MRL number"
        {...bind('words')}
      />
      <label className="block text-sm font-semibold">
        Site
        <select className="input" {...bind('siteId')}>
          <option value="">All sites</option>
          {sites.map((site) => (
            <option key={site.id} value={site.id}>
              {site.name}
            </option>
          ))}
        </select>
      </label>
      <Field label="Received from" type="date" max={filter.to || undefined} {...bind('from')} />
      <Field label="Received to" type="date" min={filter.from || undefined} {...bind('to')} />
      {Object.values(filter).some(Boolean) && (
        <button type="button" className="btn" onClick={() => onChange(NO_FILTER)}>
          Clear filters
        </button>
      )}
    </search>
  );
}

function Totals({ lines }: { lines: Line[] }) {
  const totals = sumLines(lines);
  const figures = [
    ['Total with GST', totals.total, countSlips(totals.slips)],
    ['Material value', totals.value, 'without GST'],
    ['GST', totals.gst, 'on received material'],
    ['Issued value', totals.issuedValue, 'without GST'],
    ['Stock in hand', totals.stockValue, 'without GST'],
  ] as const;
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(11.5rem,1fr))] gap-x-7 gap-y-4 border-y border-line py-4">
      {figures.map(([label, paise, note], index) => (
        <div key={label}>
          <dt className="font-semibold">{label}</dt>
          <dd className={`text-2xl font-extrabold ${index === 0 ? 'text-link' : ''}`}>
            ₹{formatPaise(paise)}
          </dd>
          <dd className="text-soft">{note}</dd>
        </div>
      ))}
    </dl>
  );
}

function SiteTable({ lines }: { lines: Line[] }) {
  return (
    <>
      <h2 id="sites">Sites</h2>
      <div className="table-box">
        <table className="table" aria-labelledby="sites">
          <thead>
            <tr>
              <th>Site</th>
              <th className="num">Slips</th>
              <th className="num">Material value ₹</th>
              <th className="num">GST ₹</th>
              <th className="num">Total with GST ₹</th>
              <th className="num">Issued ₹</th>
              <th className="num">Stock ₹</th>
              <th>Still in stock</th>
            </tr>
          </thead>
          <tbody>
            {sumBySite(lines).map(({ siteId, name, totals }) => {
              const percent = totals.value
                ? Math.round((totals.stockValue / totals.value) * 100)
                : 0;
              return (
                <tr key={siteId}>
                  <th scope="row">{name}</th>
                  <td className="num">{formatQty(totals.slips)}</td>
                  <td className="num">{formatPaise(totals.value)}</td>
                  <td className="num">{formatPaise(totals.gst)}</td>
                  <td className="num">{formatPaise(totals.total)}</td>
                  <td className="num">{formatPaise(totals.issuedValue)}</td>
                  <td className="num">{formatPaise(totals.stockValue)}</td>
                  <td>
                    <span className="mr-2.5 inline-block h-2 w-28 overflow-hidden rounded-sm bg-line">
                      <span className="block h-full bg-link" style={{ width: `${percent}%` }} />
                    </span>
                    {percent}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function LineTable({ lines }: { lines: Line[] }) {
  const [shown, setShown] = useState(PAGE_SIZE);
  return (
    <>
      <h2 id="received">Received material</h2>
      <div className="table-box">
        <table className="table" aria-labelledby="received">
          <thead>
            <tr>
              <th>MRL number</th>
              <th>Site</th>
              <th>Received</th>
              <th>Material</th>
              <th className="num">Received quantity</th>
              <th className="num">Issued</th>
              <th className="num">Stock</th>
              <th className="num">Rate ₹</th>
              <th className="num">Value ₹</th>
              <th className="num">GST ₹</th>
              <th className="num">Total ₹</th>
              <th>Supplier</th>
              <th>Bill number</th>
              <th>PO number</th>
            </tr>
          </thead>
          <tbody>
            {lines.slice(0, shown).map((line) => (
              <tr key={line.item.id}>
                <td>{line.receipt.mrlNo}</td>
                <td>{line.siteName}</td>
                <td>{formatDate(line.receipt.receivedDate)}</td>
                <td className="wide">{line.item.material}</td>
                <td className="num">
                  {formatQty(line.item.received)} {line.item.unit}
                </td>
                <td className="num">{formatQty(line.item.issued)}</td>
                <td className="num">{formatQty(line.stock)}</td>
                <td className="num">{formatRate(line.item.rate)}</td>
                <td className="num">{formatPaise(line.value)}</td>
                <td className="num">{formatPaise(line.gst)}</td>
                <td className="num">{formatPaise(line.total)}</td>
                <td>{line.receipt.supplier}</td>
                <td>{line.receipt.billNo}</td>
                <td>{line.receipt.poNo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {lines.length > shown && (
        <button
          type="button"
          className="btn justify-self-start"
          onClick={() => setShown(shown + PAGE_SIZE)}
        >
          Show {PAGE_SIZE} more of {formatQty(lines.length)}
        </button>
      )}
    </>
  );
}
