import { useState } from 'react';
import { Card } from '../../components/Card';
import { SegmentTabs } from '../../components/opensource-ui/segment-tabs';
import { ShowMore } from '../../components/ShowMore';
import { StatusBadge } from '../../components/StatusBadge';
import { formatPaise, formatQty } from '../../lib/format';
import { sumByMaterial, type Line } from '../../lib/report';
import { ReportPage } from './ReportPage';

const PAGE_SIZE = 100;
const LOW_SHARE = 0.25;
const TABS = ['All', 'In stock', 'Low', 'Used up'] as const;
type Tab = (typeof TABS)[number];
type Material = ReturnType<typeof sumByMaterial>[number];
type SortKey = 'material' | 'stock' | 'stockValue';

function statusOf({ stock, received }: Material): Exclude<Tab, 'All'> {
  if (stock <= 0) return 'Used up';
  return stock / received < LOW_SHARE ? 'Low' : 'In stock';
}

export function StockPage() {
  return <ReportPage title="Stock">{({ lines }) => <StockTable lines={lines} />}</ReportPage>;
}

function StockTable({ lines }: { lines: Line[] }) {
  const [tab, setTab] = useState<Tab>('All');
  const [sort, setSort] = useState<{ key: SortKey; isUp: boolean }>({
    key: 'stockValue',
    isUp: false,
  });
  const [shown, setShown] = useState(PAGE_SIZE);
  const all = sumByMaterial(lines);
  const isIn = (material: Material, wanted: Tab) =>
    wanted === 'All' || statusOf(material) === wanted;
  const materials = all
    .filter((material) => isIn(material, tab))
    .sort((a, b) => {
      const order =
        sort.key === 'material' ? a.material.localeCompare(b.material) : a[sort.key] - b[sort.key];
      return sort.isUp ? order : -order;
    });
  const value = materials.reduce((sum, material) => sum + material.stockValue, 0);

  const sortHeader = (key: SortKey, label: string, className = '') => {
    const isActive = sort.key === key;
    return (
      <th
        className={className}
        aria-sort={isActive ? (sort.isUp ? 'ascending' : 'descending') : 'none'}
      >
        <button
          type="button"
          className={`cursor-pointer tracking-wider uppercase hover:text-neutral-900 ${isActive ? 'text-neutral-900' : ''}`}
          onClick={() => setSort({ key, isUp: isActive ? !sort.isUp : key === 'material' })}
        >
          {label} <span aria-hidden="true">{isActive ? (sort.isUp ? '↑' : '↓') : ''}</span>
        </button>
      </th>
    );
  };

  return (
    <Card
      title="Materials"
      note={
        <>
          {formatQty(materials.length)} materials, stock worth{' '}
          <span className="font-mono text-neutral-700">₹{formatPaise(value)}</span> without GST
        </>
      }
      action={
        <SegmentTabs
          label="Show materials"
          value={tab}
          onChange={setTab}
          options={TABS.map((option) => ({
            value: option,
            count: all.filter((material) => isIn(material, option)).length,
          }))}
        />
      }
    >
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              {sortHeader('material', 'Material')}
              <th>Status</th>
              <th className="text-right">Received</th>
              <th className="text-right">Issued</th>
              {sortHeader('stock', 'Stock', 'text-right')}
              <th>Left</th>
              {sortHeader('stockValue', 'Value ₹', 'text-right')}
            </tr>
          </thead>
          <tbody>
            {materials.slice(0, shown).map((material) => {
              const percent = Math.round((material.stock / material.received) * 100);
              return (
                <tr key={material.key} className="hover:bg-neutral-50/80">
                  <th scope="row" className="min-w-44 whitespace-normal!">
                    <span className="block font-medium">{material.material}</span>
                    <span className="block text-xs text-neutral-500">
                      {material.sites.join(', ')}
                    </span>
                  </th>
                  <td>
                    <StatusBadge>{statusOf(material)}</StatusBadge>
                  </td>
                  <td className="num">{formatQty(material.received)}</td>
                  <td className="num">{formatQty(material.issued)}</td>
                  <td className="num font-semibold!">
                    {formatQty(material.stock)} {material.unit}
                  </td>
                  <td>
                    <span className="inline-flex items-center gap-2 font-mono text-xs">
                      <span className="h-1.5 w-16 rounded-full bg-neutral-100">
                        <span
                          className="block h-full rounded-full bg-neutral-800"
                          style={{ width: `${percent}%` }}
                        />
                      </span>
                      {percent}%
                    </span>
                  </td>
                  <td className="num">{formatPaise(material.stockValue)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="pt-4">
        <ShowMore shown={shown} total={materials.length} step={PAGE_SIZE} onMore={setShown} />
      </div>
    </Card>
  );
}
