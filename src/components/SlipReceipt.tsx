import { formatDate, formatMrlNo, formatPaise, formatQty, formatRate } from '../lib/format';
import type { Slip } from '../lib/report';
import { ThermalReceiptCard } from './opensource-ui/thermal-receipt-card';

export function SlipReceipt({ slip, className }: { slip: Slip; className?: string }) {
  const { receipt, siteName, lines, totals } = slip;
  return (
    <ThermalReceiptCard
      title={formatMrlNo(receipt.mrlNo)}
      subtitle={receipt.supplier}
      meta={`${siteName}, ${formatDate(receipt.receivedDate)}`}
      items={lines.map(({ item, value }) => ({
        key: item.id,
        name: item.material,
        detail: `${formatQty(item.received)} ${item.unit} × ₹${formatRate(item.rate)}`,
        price: formatPaise(value),
      }))}
      totals={[
        { label: 'Material', value: formatPaise(totals.value) },
        { label: 'GST', value: formatPaise(totals.gst) },
        { label: 'TOTAL ₹', value: formatPaise(totals.total), isStrong: true },
      ]}
      footer={[
        `Bill ${receipt.billNo}`,
        receipt.invoiceNo && `Invoice ${receipt.invoiceNo}`,
        `PO ${receipt.poNo}`,
      ]
        .filter(Boolean)
        .join(', ')}
      {...(className !== undefined && { className })}
    />
  );
}
