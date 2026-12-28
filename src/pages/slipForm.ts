import type { NewReceipt } from '../data/types';
import { today } from '../lib/format';
import { cleanGstNo } from '../lib/gst';
import { gstInPaise, valueInPaise } from '../lib/money';

/** What the form holds while someone types. Numbers stay as text until the slip is saved. */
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
  | 'poNo'
  | 'poDate'
  | 'supplier'
  | 'supplierGst'
  | 'transport'
  | 'unloading',
  string
> & { registered: boolean; items: ItemForm[] };

export const emptyItem = (): ItemForm => ({
  id: crypto.randomUUID(),
  material: '',
  unit: 'Nos',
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
  poNo: '',
  poDate: '',
  supplier: '',
  registered: true,
  supplierGst: '',
  transport: '',
  unloading: '',
  items: [emptyItem()],
});

const toNumber = (text: string) => (text.trim() === '' ? NaN : Number(text));

export const toNewReceipt = (form: SlipForm): NewReceipt => ({
  ...form,
  billNo: form.billNo.trim(),
  poNo: form.poNo.trim(),
  supplier: form.supplier.trim(),
  supplierGst: cleanGstNo(form.supplierGst),
  items: form.items.map((item) => ({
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

/** The total with GST in paise, or undefined until every material has its numbers. */
export function slipTotal(form: SlipForm): number | undefined {
  let total = 0;
  for (const { received, rate, gst } of toNewReceipt(form).items) {
    if (![received, rate, gst].every(Number.isFinite)) return undefined;
    const value = valueInPaise(received, rate);
    total += value + gstInPaise(value, gst);
  }
  return total;
}
