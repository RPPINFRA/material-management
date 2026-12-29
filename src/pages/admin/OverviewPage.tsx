import { useId } from 'react';
import { Link, useLocation } from 'react-router';
import { BackupNotice } from '../../components/BackupNotice';
import { Card } from '../../components/Card';
import { MonthChart } from '../../components/MonthChart';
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
    <ReportPage title="Overview" intro={<BackupNotice />}>
      {({ lines, changes }) => (
        <>
          <div className="grid items-start gap-x-14 gap-y-10 grid-cols-[minmax(0,1fr)] pt-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="grid min-w-0 gap-12">
              <Flow lines={lines} />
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

function Flow({ lines }: { lines: Line[] }) {
  const { value, issuedValue, stockValue, slips } = sumLines(lines);
  const issuedPercent = value ? Math.round((issuedValue / value) * 100) : 0;
  const parts = [
    { label: 'issued', paise: issuedValue, percent: issuedPercent, look: 'mesh-issued' },
    {
      label: 'still in stock',
      paise: stockValue,
      percent: 100 - issuedPercent,
      look: 'mesh-stock',
    },
  ];
  return (
    <div className="grid gap-2">
      <div className="mesh mesh-received grid min-h-52 content-between gap-8 rounded-[1.75rem] p-6 md:p-8">
        <p className="text-sm font-medium">{countSlips(slips)}</p>
        <p>
          <span className="block text-[clamp(2.4rem,6vw,4.4rem)] leading-none font-semibold tracking-[-0.03em]">
            ₹{formatWholeRupees(value)}
          </span>
          <span className="mt-2.5 block text-lg">of material received</span>
        </p>
      </div>
      <div className="flex gap-2">
        {parts.map(({ label, paise, percent, look }) => (
          <div
            key={label}
            className={`mesh ${look} grid min-h-40 min-w-36 basis-0 content-between gap-6 rounded-[1.75rem] p-5 md:p-6`}
            style={{ flexGrow: Math.max(percent, 1) }}
          >
            <p className="text-sm font-medium">{percent}%</p>
            <p>
              <span className="block text-[clamp(1.3rem,3vw,2.1rem)] leading-none font-semibold tracking-[-0.025em]">
                ₹{formatWholeRupees(paise)}
              </span>
              <span className="mt-2 block text-[15px]">{label}</span>
            </p>
          </div>
        ))}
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
            <span className="figures text-rose-700">₹{formatPaise(total)}</span> billed but not
            delivered, on {shortages.length} {shortages.length === 1 ? 'line' : 'lines'}
          </>
        )
      }
    >
      <ul className="divide-y divide-neutral-100 border-y border-neutral-100">
        {shortages.slice(0, TOP).map(({ line, missing, value }) => (
          <li key={line.item.id} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 py-3">
            <span className="text-[13px] font-medium">{line.item.material}</span>
            <span className="text-right figures text-xs font-medium text-rose-700">
              −{formatQty(missing)} {line.item.unit}
            </span>
            <span className="text-xs text-neutral-500">
              {line.receipt.supplier}, {formatMrlNo(line.receipt.mrlNo)}, {line.siteName}
            </span>
            <span className="text-right figures text-xs text-neutral-500">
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
              <span className="figures text-xs">
                {formatQty(material.stock)} {material.unit}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="h-1.5 flex-1 rounded-full bg-neutral-100">
                <span
                  className="block h-full fill-stock rounded-full"
                  style={{ width: `${(material.stockValue / largest) * 100}%` }}
                />
              </span>
              <span className="w-24 text-right figures text-xs text-neutral-500">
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
