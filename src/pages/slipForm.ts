import type { NewReceipt } from '../data/types';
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
  | 'poNo'
  | 'poDate'
  | 'supplier'
  | 'supplierGst'
  | 'transport'
  | 'unloading',
  string
> & { registered: boolean; items: ItemForm[] };

export const UNITS = [
  'MT',
  'Kg',
  'mts',
  'unit',
  'nos',
  'bag',
  'coil',
  'ltr',
  'pac',
  'cum',
  'cft',
  'set',
  'sqft',
  'pair',
];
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
