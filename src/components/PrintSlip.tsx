import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  formatDate,
  formatDateTime,
  formatMrlNo,
  formatPaise,
  formatQty,
  formatRate,
} from '../lib/format';
import type { Slip } from '../lib/report';
import { BrandMark } from './Brand';
import { describeEntry } from './SlipHistory';

const SIGNATURES = ['Received by', 'Checked by', 'Approved by'];

export function PrintSlip({ slip, onDone }: { slip: Slip; onDone: () => void }) {
  const { receipt, siteName, lines, totals } = slip;
  const name = formatMrlNo(receipt.mrlNo);

  useEffect(() => {
    const title = document.title;
    document.title = `${name} ${receipt.supplier}`.replace(/[\\/:*?"<>|]+/g, '-');
    window.addEventListener('afterprint', onDone);
    const timer = setTimeout(() => window.print(), 80);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('afterprint', onDone);
      document.title = title;
    };
  }, [name, onDone, receipt.supplier]);

  const facts = [
    ['Supplier', receipt.supplier],
    ['Supplier GST number', receipt.supplierGst],
    ['Site', siteName],
    ['Place', receipt.place],
    ['Bill', [receipt.billNo, formatDate(receipt.billDate)].filter(Boolean).join(', ')],
    ['Invoice', [receipt.invoiceNo, formatDate(receipt.invoiceDate)].filter(Boolean).join(', ')],
    ['Purchase order', [receipt.poNo, formatDate(receipt.poDate)].filter(Boolean).join(', ')],
    ['Transport', receipt.transport],
    ['Unloading site', receipt.unloading],
  ].filter(([, value]) => value);

  return createPortal(
    <article className="print-sheet">
      <header>
        <BrandMark className="size-12" />
        <div>
          <strong>RPP Infra Projects Limited</strong>
          <span>Material received list</span>
        </div>
        <div className="print-number">
          <strong>{name}</strong>
          <span>Received {formatDate(receipt.receivedDate)}</span>
        </div>
      </header>
      {receipt.cancelled && <p className="print-cancelled">Cancelled</p>}
      <dl>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <table>
        <thead>
          <tr>
            <th>No.</th>
            <th>Material</th>
            <th>Unit</th>
            <th>Billed</th>
            <th>Received</th>
            <th>Rate ₹</th>
            <th>Value ₹</th>
            <th>GST</th>
            <th>Total ₹</th>
          </tr>
        </thead>
        <tbody>
          {lines.map(({ item, value, total }, index) => {
            const missing = item.billQty - item.received;
            const notes = [
              missing > 0 && `${formatQty(missing)} ${item.unit} less than billed`,
              item.tcNo && `Test certificate ${item.tcNo}`,
              item.remarks,
            ].filter(Boolean);
            return (
              <tr key={item.id}>
                <td>{index + 1}</td>
                <td>
                  {item.material}
                  {notes.length > 0 && <small>{notes.join('. ')}</small>}
                </td>
                <td>{item.unit}</td>
                <td>{formatQty(item.billQty)}</td>
                <td>{formatQty(item.received)}</td>
                <td>{formatRate(item.rate)}</td>
                <td>{formatPaise(value)}</td>
                <td>{receipt.registered ? `${item.gst}%` : 'None'}</td>
                <td>{formatPaise(total)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan={8}>Material</th>
            <td>{formatPaise(totals.value)}</td>
          </tr>
          <tr>
            <th colSpan={8}>GST</th>
            <td>{formatPaise(totals.gst)}</td>
          </tr>
          <tr className="print-total">
            <th colSpan={8}>Total ₹</th>
            <td>{formatPaise(totals.total)}</td>
          </tr>
        </tfoot>
      </table>
      <div className="print-signatures">
        {SIGNATURES.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <footer>
        {receipt.history.map((entry) => (
          <span key={entry.id}>
            {describeEntry(entry)}
            {entry.reason && `. ${entry.reason}`}
          </span>
        ))}
        <span>
          Entered by {receipt.createdBy || 'an earlier version'},{' '}
          {formatDateTime(receipt.createdAt)}
        </span>
      </footer>
    </article>,
    document.body,
  );
}
