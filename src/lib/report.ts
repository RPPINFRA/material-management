import type { Item, Receipt, Site } from '../data/types';
import { gstInPaise, roundQty, valueInPaise } from './money';

/** One material of one slip, with its amounts. Money is in paise. */
export interface Line {
  receipt: Receipt;
  item: Item;
  siteName: string;
  stock: number;
  value: number;
  gst: number;
  total: number;
  issuedValue: number;
  stockValue: number;
}

export function toLines(receipts: Receipt[], sites: Site[]): Line[] {
  const siteNames = new Map(sites.map((site) => [site.id, site.name]));
  return receipts.flatMap((receipt) =>
    receipt.items.map((item) => {
      const stock = roundQty(item.received - item.issued);
      const value = valueInPaise(item.received, item.rate);
      const gst = receipt.registered ? gstInPaise(value, item.gst) : 0;
      return {
        receipt,
        item,
        siteName: siteNames.get(receipt.siteId) ?? '',
        stock,
        value,
        gst,
        total: value + gst,
        issuedValue: valueInPaise(item.issued, item.rate),
        stockValue: valueInPaise(stock, item.rate),
      };
    }),
  );
}

export interface Filter {
  words: string;
  siteId: string;
  from: string;
  to: string;
}

export const NO_FILTER: Filter = { words: '', siteId: '', from: '', to: '' };

/** Lines that match the site and dates and contain every word. */
export function filterLines(lines: Line[], { words, siteId, from, to }: Filter): Line[] {
  const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
  return lines.filter(({ receipt, item, siteName }) => {
    if (siteId && receipt.siteId !== siteId) return false;
    if (from && receipt.receivedDate < from) return false;
    if (to && receipt.receivedDate > to) return false;
    const text = [
      receipt.mrlNo,
      siteName,
      receipt.poNo,
      receipt.billNo,
      receipt.supplier,
      receipt.supplierGst,
      item.material,
      item.tcNo,
    ]
      .join(' ')
      .toLowerCase();
    return wanted.every((word) => text.includes(word));
  });
}

export function sumLines(lines: Line[]) {
  const totals = { value: 0, gst: 0, total: 0, issuedValue: 0, stockValue: 0 };
  for (const line of lines) {
    totals.value += line.value;
    totals.gst += line.gst;
    totals.total += line.total;
    totals.issuedValue += line.issuedValue;
    totals.stockValue += line.stockValue;
  }
  return { ...totals, slips: new Set(lines.map((line) => line.receipt.id)).size };
}

export function sumBySite(lines: Line[]) {
  return [...Map.groupBy(lines, (line) => line.receipt.siteId)]
    .map(([siteId, group]) => ({
      siteId,
      name: group[0]?.siteName ?? '',
      totals: sumLines(group),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
