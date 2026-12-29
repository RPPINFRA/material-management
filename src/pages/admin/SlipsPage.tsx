import { SlipsTable } from '../../components/SlipsTable';
import { toCsv } from '../../lib/csv';
import { download } from '../../lib/download';
import { today } from '../../lib/format';
import { groupBySlip, type Line } from '../../lib/report';
import { ReportPage } from './ReportPage';

export function SlipsPage() {
  return (
    <ReportPage title="Slips">
      {({ lines }) => (
        <SlipsTable
          showSite
          slips={groupBySlip(lines)}
          action={
            <button type="button" className="btn" onClick={() => downloadLines(lines)}>
              Download for Excel
            </button>
          }
        />
      )}
    </ReportPage>
  );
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
