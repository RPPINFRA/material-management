import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { BackupNotice } from '../../components/BackupNotice';
import { MonthChart } from '../../components/MonthChart';
import { ShareBar } from '../../components/ShareBar';
import { Rupees } from '../../components/Rupees';
import { countSlips, formatMrlNo, formatPaise, formatQty } from '../../lib/format';
import {
  findShortages,
  sumByMaterial,
  sumByMonth,
  sumBySite,
  sumBySupplier,
  sumLines,
  type Line,
} from '../../lib/report';
import { ReportPage } from './ReportPage';

const TOP = 5;

export function OverviewPage() {
  return (
    <ReportPage title="Overview" intro={<BackupNotice />}>
      {({ lines, changes }) => (
        <div className="grid gap-5">
          <Totals lines={lines} />
          <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
            <Section title="Value by month, without GST">
              <MonthChart months={sumByMonth(lines, changes)} />
            </Section>
            <Shortages lines={lines} />
          </div>
          <SiteTable lines={lines} />
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <TopStock lines={lines} />
            <TopSuppliers lines={lines} />
          </div>
        </div>
      )}
    </ReportPage>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card grid content-start gap-4">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function TableSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="table-box pb-2">
      <h2 className="sticky left-0 w-fit px-5 pt-6 pb-1 sm:px-7">{title}</h2>
      {children}
    </section>
  );
}

function Totals({ lines }: { lines: Line[] }) {
  const totals = sumLines(lines);
  const percent = (part: number) => (totals.value ? (part / totals.value) * 100 : 0);
  const parts = [
    { label: 'Issued', paise: totals.issuedValue, color: 'bg-issued' },
    { label: 'Stock in hand', paise: totals.stockValue, color: 'bg-stock' },
  ];
  return (
    <dl className="grid gap-5 lg:grid-cols-[2fr_1fr]">
      <div className="card grid content-between gap-8 lg:row-span-2">
        <div>
          <dt className="text-soft">Material received, without GST</dt>
          <dd className="mt-1 text-[clamp(2.3rem,6vw,5.2rem)] leading-none font-medium tracking-[-0.035em]">
            <Rupees paise={totals.value} />
          </dd>
        </div>
        <div className="grid gap-4">
          <div className="flex h-3.5 gap-0.5" aria-hidden="true">
            {parts.map(({ label, paise, color }) => (
              <span
                key={label}
                className={`rounded-sm first:rounded-l-full last:rounded-r-full ${color}`}
                style={{ width: `${percent(paise)}%` }}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-12 gap-y-4">
            {parts.map(({ label, paise, color }) => (
              <div key={label}>
                <dt className="flex items-center gap-2 text-soft">
                  <span className={`size-2.5 rounded-full ${color}`} />
                  {label}, {Math.round(percent(paise))}%
                </dt>
                <dd className="text-2xl font-medium tracking-[-0.02em]">
                  <Rupees paise={paise} />
                </dd>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card">
        <dt className="text-soft">Total with GST</dt>
        <dd className="mt-1 text-3xl font-medium tracking-[-0.03em] sm:text-4xl">
          <Rupees paise={totals.total} />
        </dd>
        <dd className="mt-3 text-soft">{countSlips(totals.slips)}</dd>
      </div>
      <div className="card">
        <dt className="text-soft">GST</dt>
        <dd className="mt-1 text-3xl font-medium tracking-[-0.03em] sm:text-4xl">
          <Rupees paise={totals.gst} />
        </dd>
        <dd className="mt-3 text-soft">on received material</dd>
      </div>
    </dl>
  );
}

function Shortages({ lines }: { lines: Line[] }) {
  const shortages = findShortages(lines);
  const total = shortages.reduce((sum, { value }) => sum + value, 0);
  return (
    <Section title="Received less than billed">
      {shortages.length === 0 ? (
        <p className="text-soft">Every delivery has at least the quantity on its bill.</p>
      ) : (
        <>
          <p>
            Material worth <b>₹{formatPaise(total)}</b> was billed but did not arrive.
            {shortages.length > TOP && ` The ${TOP} largest of ${shortages.length}:`}
          </p>
          <ul className="grid divide-y divide-line">
            {shortages.slice(0, TOP).map(({ line, missing, value }) => (
              <li key={line.item.id} className="grid grid-cols-[1fr_auto] gap-x-4 py-3">
                <span className="font-medium">{line.item.material}</span>
                <span className="text-right font-medium">
                  {formatQty(missing)} {line.item.unit} short
                </span>
                <span className="text-soft">
                  {line.receipt.supplier}, {formatMrlNo(line.receipt.mrlNo)}, {line.siteName}
                </span>
                <span className="text-right text-soft">₹{formatPaise(value)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Section>
  );
}

function SiteTable({ lines }: { lines: Line[] }) {
  return (
    <TableSection title="Sites">
      <table className="table">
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
          {sumBySite(lines).map(({ siteId, name, totals }) => (
            <tr key={siteId}>
              <th scope="row">{name}</th>
              <td className="num">{formatQty(totals.slips)}</td>
              <td className="num">{formatPaise(totals.value)}</td>
              <td className="num">{formatPaise(totals.gst)}</td>
              <td className="num">{formatPaise(totals.total)}</td>
              <td className="num">{formatPaise(totals.issuedValue)}</td>
              <td className="num">{formatPaise(totals.stockValue)}</td>
              <td>
                <ShareBar
                  percent={totals.value ? Math.round((totals.stockValue / totals.value) * 100) : 0}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableSection>
  );
}

function TopStock({ lines }: { lines: Line[] }) {
  const { search } = useLocation();
  const materials = sumByMaterial(lines).filter(({ stock }) => stock > 0);
  return (
    <TableSection title="Most valuable stock">
      <table className="table">
        <thead>
          <tr>
            <th className="w-full">Material</th>
            <th className="num">Stock</th>
            <th className="num">Value ₹</th>
          </tr>
        </thead>
        <tbody>
          {materials.slice(0, TOP).map((material) => (
            <tr key={material.key}>
              <td className="whitespace-normal!">{material.material}</td>
              <td className="num">
                {formatQty(material.stock)} {material.unit}
              </td>
              <td className="num">{formatPaise(material.stockValue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-5 py-4 sm:px-7">
        <Link to={{ pathname: '/admin/stock', search }}>See all stock</Link>
      </p>
    </TableSection>
  );
}

function TopSuppliers({ lines }: { lines: Line[] }) {
  return (
    <TableSection title="Largest suppliers">
      <table className="table">
        <thead>
          <tr>
            <th className="w-full">Supplier</th>
            <th className="num">Slips</th>
            <th className="num">Total with GST ₹</th>
          </tr>
        </thead>
        <tbody>
          {sumBySupplier(lines)
            .slice(0, TOP)
            .map(({ key, name, totals }) => (
              <tr key={key}>
                <td className="whitespace-normal!">{name}</td>
                <td className="num">{formatQty(totals.slips)}</td>
                <td className="num">{formatPaise(totals.total)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </TableSection>
  );
}
