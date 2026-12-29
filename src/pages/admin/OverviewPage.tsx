import { useId, type CSSProperties } from 'react';
import { Link, useLocation } from 'react-router';
import { BackupNotice } from '../../components/BackupNotice';
import { Card } from '../../components/Card';
import { MonthChart } from '../../components/MonthChart';
import { Rupee } from '../../components/Rupee';
import { ThermalReceiptCard } from '../../components/opensource-ui/thermal-receipt-card';
import {
  countSlips,
  formatMrlNo,
  formatPaise,
  formatQty,
  formatWholeRupees,
} from '../../lib/format';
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
const TOP_SUPPLIERS = 4;

export function OverviewPage() {
  return (
    <ReportPage intro={<BackupNotice />}>
      {({ lines, changes }) => (
        <>
          <div className="grid items-start gap-x-14 gap-y-10 grid-cols-[minmax(0,1fr)] pt-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="grid min-w-0 gap-12">
              <Headline lines={lines} />
              <Card title="Value by month" note="Without GST">
                <MonthChart months={sumByMonth(lines, changes)} />
              </Card>
            </div>
            <div className="grid gap-12">
              <Bill lines={lines} />
              <TopSuppliers lines={lines} />
            </div>
          </div>
          <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-2">
            <Shortages lines={lines} />
            <TopStock lines={lines} />
          </div>
          <div className="mt-6">
            <SiteTable lines={lines} />
          </div>
        </>
      )}
    </ReportPage>
  );
}

const marker = (color: string) => ({ '--marker': color }) as CSSProperties;

function Headline({ lines }: { lines: Line[] }) {
  const { value, issuedValue, stockValue } = sumLines(lines);
  const issuedPercent = value ? Math.round((issuedValue / value) * 100) : 0;
  const parts = [
    { label: 'Issued', paise: issuedValue, percent: issuedPercent, color: 'bg-issued' },
    { label: 'In stock', paise: stockValue, percent: 100 - issuedPercent, color: 'bg-stock' },
  ];
  return (
    <div className="grid gap-7">
      <h1 className="text-[clamp(2.1rem,5vw,3.9rem)]! leading-[1.14]!">
        <span className="block">
          <span className="marker" style={marker('#a5f3fc')}>
            <Rupee />
            {formatWholeRupees(value)}
          </span>{' '}
          of material received,
        </span>
        <span className="block">
          <span className="marker" style={marker('#a7f3d0')}>
            <Rupee />
            {formatWholeRupees(stockValue)}
          </span>{' '}
          still in stock.
        </span>
      </h1>
      <div className="grid gap-3">
        <div className="flex h-2 gap-0.5" aria-hidden="true">
          {parts.map(({ label, percent, color }) => (
            <span
              key={label}
              className={`first:rounded-l-full last:rounded-r-full ${color}`}
              style={{ width: `${percent}%` }}
            />
          ))}
        </div>
        <dl className="flex flex-wrap gap-x-8 gap-y-1 text-xs">
          {parts.map(({ label, paise, percent, color }) => (
            <div key={label} className="flex items-center gap-2">
              <span className={`size-2 rounded-full ${color}`} />
              <dt className="text-neutral-600">{label}</dt>
              <dd className="font-mono">
                ₹{formatWholeRupees(paise)}, {percent}%
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function Bill({ lines }: { lines: Line[] }) {
  const totals = sumLines(lines);
  return (
    <ThermalReceiptCard
      className="mx-auto lg:rotate-1"
      title="Total bill"
      subtitle="RPP Infra Projects Limited"
      meta={countSlips(totals.slips)}
      items={sumBySite(lines).map((site) => ({
        key: site.siteId,
        name: site.name,
        detail: countSlips(site.totals.slips),
        price: formatPaise(site.totals.value),
      }))}
      totals={[
        { label: 'Material', value: formatPaise(totals.value) },
        { label: 'GST', value: formatPaise(totals.gst) },
        { label: 'TOTAL ₹', value: formatPaise(totals.total), isStrong: true },
      ]}
    />
  );
}

function Shortages({ lines }: { lines: Line[] }) {
  const shortages = findShortages(lines);
  const total = shortages.reduce((sum, { value }) => sum + value, 0);
  return (
    <Card
      title="Received less than billed"
      note={
        shortages.length === 0 ? (
          'Every delivery has at least the quantity on its bill.'
        ) : (
          <>
            <span className="font-mono text-rose-700">₹{formatPaise(total)}</span> billed but not
            delivered, on {shortages.length} {shortages.length === 1 ? 'line' : 'lines'}
          </>
        )
      }
    >
      <ul className="divide-y divide-neutral-100 border-y border-neutral-100">
        {shortages.slice(0, TOP).map(({ line, missing, value }) => (
          <li key={line.item.id} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 py-3">
            <span className="text-[13px] font-medium">{line.item.material}</span>
            <span className="text-right font-mono text-xs font-medium text-rose-700">
              −{formatQty(missing)} {line.item.unit}
            </span>
            <span className="text-xs text-neutral-500">
              {line.receipt.supplier}, {formatMrlNo(line.receipt.mrlNo)}, {line.siteName}
            </span>
            <span className="text-right font-mono text-xs text-neutral-500">
              ₹{formatPaise(value)}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function TopStock({ lines }: { lines: Line[] }) {
  const { search } = useLocation();
  const materials = sumByMaterial(lines).filter(({ stock }) => stock > 0);
  const largest = materials[0]?.stockValue ?? 1;
  return (
    <Card
      title="Most valuable stock"
      note="Without GST"
      action={
        <Link className="link text-xs" to={{ pathname: '/admin/stock', search }}>
          See all stock
        </Link>
      }
    >
      <ul className="divide-y divide-neutral-100 border-y border-neutral-100">
        {materials.slice(0, TOP).map((material) => (
          <li key={material.key} className="grid gap-2 py-3">
            <div className="flex justify-between gap-4">
              <span className="text-[13px] font-medium">{material.material}</span>
              <span className="font-mono text-xs">
                {formatQty(material.stock)} {material.unit}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="h-1.5 flex-1 rounded-full bg-neutral-100">
                <span
                  className="block h-full rounded-full bg-stock"
                  style={{ width: `${(material.stockValue / largest) * 100}%` }}
                />
              </span>
              <span className="w-24 text-right font-mono text-xs text-neutral-500">
                ₹{formatWholeRupees(material.stockValue)}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function SiteTable({ lines }: { lines: Line[] }) {
  const id = useId();
  return (
    <Card title="Sites" note="Without GST">
      <div className="overflow-x-auto">
        <table className="table" id={id}>
          <thead>
            <tr>
              <th>Site</th>
              <th className="text-right">Slips</th>
              <th className="text-right">Received ₹</th>
              <th className="text-right">Issued ₹</th>
              <th className="text-right">Stock ₹</th>
            </tr>
          </thead>
          <tbody>
            {sumBySite(lines).map(({ siteId, name, totals }) => (
              <tr key={siteId}>
                <th scope="row" className="font-medium!">
                  {name}
                </th>
                <td className="num">{formatQty(totals.slips)}</td>
                <td className="num">{formatWholeRupees(totals.value)}</td>
                <td className="num">{formatWholeRupees(totals.issuedValue)}</td>
                <td className="num font-semibold!">{formatWholeRupees(totals.stockValue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function TopSuppliers({ lines }: { lines: Line[] }) {
  return (
    <Card title="Largest suppliers" note="With GST">
      <table className="table">
        <thead>
          <tr>
            <th>Supplier</th>
            <th className="text-right">Total ₹</th>
          </tr>
        </thead>
        <tbody>
          {sumBySupplier(lines)
            .slice(0, TOP_SUPPLIERS)
            .map(({ key, name, totals }) => (
              <tr key={key}>
                <td className="whitespace-normal!">{name}</td>
                <td className="num font-semibold!">{formatWholeRupees(totals.total)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </Card>
  );
}
