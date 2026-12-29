import { useState } from 'react';
import { ShareBar } from '../../components/ShareBar';
import { ShowMore } from '../../components/ShowMore';
import { formatPaise, formatQty } from '../../lib/format';
import { sumByMaterial, type Line } from '../../lib/report';
import { ReportPage } from './ReportPage';

const PAGE_SIZE = 100;

export function StockPage() {
  return <ReportPage title="Stock">{({ lines }) => <StockTable lines={lines} />}</ReportPage>;
}

function StockTable({ lines }: { lines: Line[] }) {
  const [withEmpty, setWithEmpty] = useState(false);
  const [shown, setShown] = useState(PAGE_SIZE);
  const all = sumByMaterial(lines);
  const materials = withEmpty ? all : all.filter(({ stock }) => stock > 0);
  const value = materials.reduce((sum, material) => sum + material.stockValue, 0);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>
          {formatQty(materials.length)} materials, stock worth <b>₹{formatPaise(value)}</b> without
          GST
        </p>
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            className="size-5 accent-ink"
            checked={withEmpty}
            onChange={(event) => setWithEmpty(event.target.checked)}
          />
          Show materials with no stock left
        </label>
      </div>
      <div className="table-box">
        <table className="table">
          <thead>
            <tr>
              <th>Material</th>
              <th>Unit</th>
              <th className="num">Received</th>
              <th className="num">Issued</th>
              <th className="num">Stock</th>
              <th className="num">Stock value ₹</th>
              <th>Still in stock</th>
              <th>Sites</th>
            </tr>
          </thead>
          <tbody>
            {materials.slice(0, shown).map((material) => (
              <tr key={material.key}>
                <th scope="row" className="wide">
                  {material.material}
                </th>
                <td>{material.unit}</td>
                <td className="num">{formatQty(material.received)}</td>
                <td className="num">{formatQty(material.issued)}</td>
                <td className="num font-semibold">{formatQty(material.stock)}</td>
                <td className="num">{formatPaise(material.stockValue)}</td>
                <td>
                  <ShareBar percent={Math.round((material.stock / material.received) * 100)} />
                </td>
                <td className="wide">{material.sites.join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ShowMore shown={shown} total={materials.length} step={PAGE_SIZE} onMore={setShown} />
    </>
  );
}
