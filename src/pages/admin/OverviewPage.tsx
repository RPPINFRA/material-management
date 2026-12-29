import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { BackupNotice } from '../../components/BackupNotice';
import { MonthChart } from '../../components/MonthChart';
import { ShareBar } from '../../components/ShareBar';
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
        <div className="grid gap-9">
          <Totals lines={lines} />
          <div className="grid items-start gap-9 xl:grid-cols-[1.35fr_1fr]">
            <Section title="Value by month, without GST">
              <MonthChart months={sumByMonth(lines, changes)} />
            </Section>
            <Shortages lines={lines} />
          </div>
          <SiteTable lines={lines} />
          <div className="grid items-start gap-9 xl:grid-cols-2">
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
    <section className="grid gap-3">
      <h2>{title}</h2>
      {children}
    </section>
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
          <ul className="grid divide-y divide-line border-y border-line">
            {shortages.slice(0, TOP).map(({ line, missing, value }) => (
              <li key={line.item.id} className="grid grid-cols-[1fr_auto] gap-x-4 py-2.5">
                <span className="font-semibold">{line.item.material}</span>
                <span className="text-right font-semibold">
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
    <Section title="Sites">
      <div className="table-box">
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
                    percent={
                      totals.value ? Math.round((totals.stockValue / totals.value) * 100) : 0
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

function TopStock({ lines }: { lines: Line[] }) {
  const { search } = useLocation();
  const materials = sumByMaterial(lines).filter(({ stock }) => stock > 0);
  return (
    <Section title="Most valuable stock">
      <div className="table-box">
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
      </div>
      <p>
        <Link to={{ pathname: '/admin/stock', search }}>See all stock</Link>
      </p>
    </Section>
  );
}

function TopSuppliers({ lines }: { lines: Line[] }) {
  return (
    <Section title="Largest suppliers">
      <div className="table-box">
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
      </div>
    </Section>
  );
}
