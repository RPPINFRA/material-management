import { useState } from 'react';
import { ShowMore } from '../../components/ShowMore';
import { toCsv } from '../../lib/csv';
import { download } from '../../lib/download';
import {
  countSlips,
  formatDate,
  formatPaise,
  formatQty,
  formatRate,
  today,
} from '../../lib/format';
import { sumLines, type Line } from '../../lib/report';
import { ReportPage } from './ReportPage';

const PAGE_SIZE = 200;

export function SlipsPage() {
  return <ReportPage title="Slips">{({ lines }) => <SlipTable lines={lines} />}</ReportPage>;
}

function downloadLines(lines: Line[]) {
  const header = [
    'MRL number',
    'Site',
    'Received date',
    'Supplier',
    'Supplier GST number',
    'Bill number',
    'Bill date',
    'PO number',
    'PO date',
    'Material',
    'Unit',
    'Bill quantity',
    'Received quantity',
    'Issued',
    'Stock',
    'Rate',
    'Value',
    'GST %',
    'GST',
    'Total',
    'Test certificate',
    'Remarks',
  ];
  const rows = lines.map(({ receipt, item, ...line }) => [
    receipt.mrlNo,
    line.siteName,
    receipt.receivedDate,
    receipt.supplier,
    receipt.supplierGst,
    receipt.billNo,
    receipt.billDate,
    receipt.poNo,
    receipt.poDate,
    item.material,
    item.unit,
    item.billQty,
    item.received,
    item.issued,
    line.stock,
    item.rate,
    line.value / 100,
    item.gst,
    line.gst / 100,
    line.total / 100,
    item.tcNo,
    item.remarks,
  ]);
  download(`material-received-${today()}.csv`, toCsv([header, ...rows]), 'text/csv');
}

function SlipTable({ lines }: { lines: Line[] }) {
  const [shown, setShown] = useState(PAGE_SIZE);
  const { slips, total } = sumLines(lines);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>
          {countSlips(slips)}, <b>₹{formatPaise(total)}</b> with GST
        </p>
        <button type="button" className="btn" onClick={() => downloadLines(lines)}>
          Download for Excel
        </button>
      </div>
      <div className="table-box">
        <table className="table">
          <thead>
            <tr>
              <th>MRL number</th>
              <th>Site</th>
              <th>Received</th>
              <th>Material</th>
              <th className="num">Billed</th>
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
                <td className="num">{formatQty(line.item.billQty)}</td>
                <td
                  className={`num ${line.item.received < line.item.billQty ? 'font-bold text-bad' : ''}`}
                >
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
      <ShowMore shown={shown} total={lines.length} step={PAGE_SIZE} onMore={setShown} />
    </>
  );
}
