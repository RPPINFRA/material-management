import type { NewReceipt, Receipt } from '../data/types';
import { today } from '../lib/format';
import { cleanGstNo } from '../lib/gst';
import { gstInPaise, valueInPaise } from '../lib/money';

export type ItemForm = Record<
  'id' | 'material' | 'unit' | 'billQty' | 'received' | 'rate' | 'gst' | 'tcNo' | 'remarks',
  string
>;
export type SlipForm = Record<
  | 'mrlNo'
  | 'receivedDate'
  | 'place'
  | 'billNo'
  | 'billDate'
  | 'invoiceNo'
  | 'invoiceDate'
  | 'poNo'
  | 'poDate'
  | 'supplier'
  | 'supplierGst'
  | 'transport'
  | 'unloading',
  string
> & { registered: boolean; items: ItemForm[] };

export const GST_RATES = ['5', '12', '18'];

export const emptyItem = (): ItemForm => ({
  id: crypto.randomUUID(),
  material: '',
  unit: '',
  billQty: '',
  received: '',
  rate: '',
  gst: '18',
  tcNo: '',
  remarks: '',
});

export const emptySlip = (place: string): SlipForm => ({
  mrlNo: '',
  receivedDate: today(),
  place,
  billNo: '',
  billDate: '',
  invoiceNo: '',
  invoiceDate: '',
  poNo: '',
  poDate: '',
  supplier: '',
  registered: true,
  supplierGst: '',
  transport: '',
  unloading: '',
  items: [emptyItem()],
});

export const toSlipForm = (receipt: Receipt): SlipForm => ({
  mrlNo: receipt.mrlNo,
  receivedDate: receipt.receivedDate,
  place: receipt.place,
  billNo: receipt.billNo,
  billDate: receipt.billDate,
  invoiceNo: receipt.invoiceNo,
  invoiceDate: receipt.invoiceDate,
  poNo: receipt.poNo,
  poDate: receipt.poDate,
  supplier: receipt.supplier,
  registered: receipt.registered,
  supplierGst: receipt.supplierGst,
  transport: receipt.transport,
  unloading: receipt.unloading,
  items: receipt.items.map(
    ({ id, material, unit, billQty, received, rate, gst, tcNo, remarks }) => ({
      id,
      material,
      unit,
      billQty: String(billQty),
      received: String(received),
      rate: String(rate),
      gst: String(gst),
      tcNo,
      remarks,
    }),
  ),
});

const toNumber = (text: string) => (text.trim() === '' ? NaN : Number(text));

export const toNewReceipt = (form: SlipForm): NewReceipt => ({
  ...form,
  billNo: form.billNo.trim(),
  invoiceNo: form.invoiceNo.trim(),
  poNo: form.poNo.trim(),
  supplier: form.supplier.trim(),
  supplierGst: cleanGstNo(form.supplierGst),
  items: form.items.map((item) => ({
    id: item.id,
    material: item.material,
    unit: item.unit,
    billQty: toNumber(item.billQty),
    received: toNumber(item.received),
    rate: toNumber(item.rate),
    gst: form.registered ? toNumber(item.gst) : 0,
    tcNo: item.tcNo.trim(),
    remarks: item.remarks.trim(),
  })),
});

const orZero = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0);

export function priceSlip(form: SlipForm) {
  const lines = form.items.map((item) => {
    const value = valueInPaise(orZero(toNumber(item.received)), orZero(toNumber(item.rate)));
    const gst = form.registered ? gstInPaise(value, orZero(toNumber(item.gst))) : 0;
    return { ...item, value, gst };
  });
  return {
    lines,
    value: lines.reduce((sum, line) => sum + line.value, 0),
    gst: lines.reduce((sum, line) => sum + line.gst, 0),
  };
}
