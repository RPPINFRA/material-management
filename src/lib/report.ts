import type { IssueChange, Item, Receipt, Site } from '../data/types';
import { today } from './format';
import { materialKey } from './materialKey';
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

/** What is left of each material. The same material in two units is counted separately. */
export function sumByMaterial(lines: Line[]) {
  const groups = Map.groupBy(
    lines,
    ({ item }) => `${materialKey(item.material)} ${item.unit.toLowerCase()}`,
  );
  return [...groups]
    .map(([key, group]) => {
      const { material, unit } = group[0]!.item;
      const sum = (pick: (line: Line) => number) =>
        roundQty(group.reduce((total, line) => total + pick(line), 0));
      return {
        key,
        material,
        unit,
        received: sum((line) => line.item.received),
        issued: sum((line) => line.item.issued),
        stock: sum((line) => line.stock),
        stockValue: sumLines(group).stockValue,
        sites: [...new Set(group.map((line) => line.siteName))].sort(),
      };
    })
    .sort((a, b) => b.stockValue - a.stockValue || a.material.localeCompare(b.material));
}

/** Suppliers, the one with the highest value first. */
export function sumBySupplier(lines: Line[]) {
  const groups = Map.groupBy(lines, ({ receipt }) => receipt.supplier.trim().toLowerCase());
  return [...groups]
    .map(([key, group]) => ({
      key,
      name: group[0]!.receipt.supplier,
      totals: sumLines(group),
    }))
    .sort((a, b) => b.totals.total - a.totals.total);
}

/** Lines where less arrived than the bill says, the most expensive first. */
export function findShortages(lines: Line[]) {
  return lines
    .filter(({ item }) => item.received < item.billQty)
    .map((line) => {
      const missing = roundQty(line.item.billQty - line.item.received);
      return { line, missing, value: valueInPaise(missing, line.item.rate) };
    })
    .sort((a, b) => b.value - a.value);
}

/** Changes of issued quantities with the line they belong to, newest first. */
export function joinChanges(lines: Line[], changes: IssueChange[]) {
  const byItem = new Map(lines.map((line) => [line.item.id, line]));
  return changes
    .flatMap((change) => {
      const line = byItem.get(change.itemId);
      return line ? [{ change, line }] : [];
    })
    .sort((a, b) => b.change.at.localeCompare(a.change.at));
}

const MONTHS_SHOWN = 12;

function nextMonth(month: string): string {
  const [year = 0, number = 0] = month.split('-').map(Number);
  return number === 12 ? `${year + 1}-01` : `${year}-${String(number + 1).padStart(2, '0')}`;
}

/**
 * Value received and issued in each month, in paise, up to the last 12 months with entries.
 * Months without entries in between are included as zero.
 */
export function sumByMonth(lines: Line[], changes: IssueChange[]) {
  const months = new Map<string, { month: string; received: number; issued: number }>();
  const at = (month: string) => {
    const totals = months.get(month) ?? { month, received: 0, issued: 0 };
    months.set(month, totals);
    return totals;
  };
  for (const { receipt, value } of lines) at(receipt.receivedDate.slice(0, 7)).received += value;
  for (const { change, line } of joinChanges(lines, changes)) {
    at(today(new Date(change.at)).slice(0, 7)).issued +=
      valueInPaise(change.newQty, line.item.rate) - valueInPaise(change.oldQty, line.item.rate);
  }
  const used = [...months.keys()].sort();
  const last = used.at(-1);
  if (!last) return [];
  for (let month = used[0]!; month < last; month = nextMonth(month)) at(month);
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month)).slice(-MONTHS_SHOWN);
}
