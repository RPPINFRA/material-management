import { Fragment } from 'react';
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
  sumByMonth,
  sumBySite,
  sumBySupplier,
  sumLines,
  type Line,
} from '../../lib/report';
import { groupByMainSite } from '../../lib/siteName';
import { ReportPage } from './ReportPage';

const TOP = 5;
const TOP_SUPPLIERS = 4;

export function OverviewPage() {
  return (
    <ReportPage title="Overview">
      {({ lines, changes }) => (
        <>
          <div className="grid items-start gap-x-5 gap-y-5 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="grid min-w-0 gap-5">
              <Flow lines={lines} />
              <Card title="Value by month">
                <MonthChart months={sumByMonth(lines, changes)} />
              </Card>
            </div>
            <div className="grid gap-7">
              <Bill lines={lines} />
              <TopSuppliers lines={lines} />
            </div>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-2">
            <Shortages lines={lines} />
            <SiteTable lines={lines} />
          </div>
        </>
      )}
    </ReportPage>
  );
}

function Flow({ lines }: { lines: Line[] }) {
  const { total, issuedValue, stockValue, slips } = sumLines(lines);
  const issuedPercent = total ? Math.round((issuedValue / total) * 100) : 0;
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
            ₹{formatWholeRupees(total)}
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
            <span className="figures text-red-600">₹{formatPaise(total)}</span> billed but not
            delivered, on {shortages.length} {shortages.length === 1 ? 'line' : 'lines'}
          </>
        )
      }
    >
      <ul className="divide-y divide-neutral-100 border-y border-neutral-100">
        {shortages.slice(0, TOP).map(({ line, missing, value }) => (
          <li key={line.item.id} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 py-3">
            <span className="text-body font-medium">{line.item.material}</span>
            <span className="flag figures justify-self-end text-xs font-semibold">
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

type Totals = ReturnType<typeof sumLines>;

function SiteFigures({ totals }: { totals: Totals }) {
  return (
    <>
      <td className="num">{formatQty(totals.slips)}</td>
      <td className="num">{formatQty(totals.slipsWithoutGst)}</td>
      <td className="num">{formatWholeRupees(totals.total)}</td>
      <td className="num">{formatWholeRupees(totals.issuedValue)}</td>
      <td className="num font-semibold!">{formatWholeRupees(totals.stockValue)}</td>
    </>
  );
}

function SiteTable({ lines }: { lines: Line[] }) {
  return (
    <Card title="Sites">
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Site</th>
              <th className="text-right">Slips</th>
              <th className="text-right">Without GST</th>
              <th className="text-right">Received ₹</th>
              <th className="text-right">Issued ₹</th>
              <th className="text-right">Stock ₹</th>
            </tr>
          </thead>
          <tbody>
            {groupByMainSite(sumBySite(lines)).map(({ main, sites }) => {
              const ids = sites.map(({ site }) => site.siteId);
              const isSplit = sites.length > 1;
              return (
                <Fragment key={main}>
                  {isSplit && (
                    <tr>
                      <th scope="row" className="font-semibold!">
                        {main}
                      </th>
                      <SiteFigures
                        totals={sumLines(
                          lines.filter(({ receipt }) => ids.includes(receipt.siteId)),
                        )}
                      />
                    </tr>
                  )}
                  {sites.map(({ site, sub }) => (
                    <tr key={site.siteId} className={isSplit ? 'text-neutral-600' : ''}>
                      <th scope="row" className={isSplit ? 'pl-7!' : 'font-semibold!'}>
                        {isSplit ? sub || 'Main site' : site.name}
                      </th>
                      <SiteFigures totals={site.totals} />
                    </tr>
                  ))}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function TopSuppliers({ lines }: { lines: Line[] }) {
  return (
    <Card title="Largest supplier">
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
