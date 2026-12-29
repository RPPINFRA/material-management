import { useState } from 'react';
import { Card } from '../../components/Card';
import { QuantityInput } from '../../components/QuantityInput';
import { SegmentTabs } from '../../components/opensource-ui/segment-tabs';
import { ShowMore } from '../../components/ShowMore';
import { StatusBadge } from '../../components/StatusBadge';
import { setLowLimit } from '../../data/materials';
import { formatPaise, formatQty } from '../../lib/format';
import { reportStock, type StockRow } from '../../lib/report';
import { ReportPage, type ReportData } from './ReportPage';

const PAGE_SIZE = 100;
const TABS = ['All', 'In stock', 'Low', 'Used up'] as const;
type Tab = (typeof TABS)[number];
type Material = StockRow;
type SortKey = 'material' | 'stock' | 'stockValue';

export function StockPage() {
  return <ReportPage title="Stock">{(data) => <StockTable {...data} />}</ReportPage>;
}

function StockTable({ lines, allLines, materials: known }: ReportData) {
  const [tab, setTab] = useState<Tab>('All');
  const [sort, setSort] = useState<{ key: SortKey; isUp: boolean }>({
    key: 'stockValue',
    isUp: false,
  });
  const [shown, setShown] = useState(PAGE_SIZE);
  const all = reportStock(lines, allLines, known);
  const isIn = (material: Material, wanted: Tab) => wanted === 'All' || material.status === wanted;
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
          <span className="figures text-neutral-700">₹{formatPaise(value)}</span> without GST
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
              <th>Low below</th>
              {sortHeader('stockValue', 'Value ₹', 'text-right')}
            </tr>
          </thead>
          <tbody>
            {materials.slice(0, shown).map((material, index) => {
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
                    <StatusBadge>{material.status}</StatusBadge>
                  </td>
                  <td className="num">{formatQty(material.received)}</td>
                  <td className="num">{formatQty(material.issued)}</td>
                  <td className="num font-semibold!">
                    {formatQty(material.stock)} {material.unit}
                  </td>
                  <td>
                    <span className="inline-flex items-center gap-2 figures text-xs">
                      <span className="h-1.5 w-16 rounded-full bg-neutral-100">
                        <span
                          className="block h-full fill-stock rounded-full"
                          style={{ width: `${percent}%` }}
                        />
                      </span>
                      {percent}%
                    </span>
                  </td>
                  <td>
                    <span className="block w-28" {...(index === 0 && { 'data-tour': 'limit' })}>
                      <QuantityInput
                        label={`Low below, ${material.material}, ${material.unit}`}
                        placeholder="25% left"
                        value={material.limit}
                        onSave={(quantity) =>
                          setLowLimit(material.material, material.unit, quantity)
                        }
                      />
                    </span>
                  </td>
                  <td className="num">{formatPaise(material.stockValue)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="pt-4 text-xs text-neutral-500">
        Type a quantity under “Low below” to choose when a material counts as low. It is compared
        with the stock of all sites together. Without one, low means less than a quarter is left.
      </p>
      <div className="pt-4">
        <ShowMore shown={shown} total={materials.length} step={PAGE_SIZE} onMore={setShown} />
      </div>
    </Card>
  );
}
