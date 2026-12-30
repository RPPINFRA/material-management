import type { IssueChange, Item, Material, Receipt, Site } from '../data/types';
import { today } from './format';
import { materialKey } from './materialKey';
import { gstInPaise, roundQty, valueInPaise } from './money';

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

export const toLines = (receipts: Receipt[], sites: Site[]) =>
  linesOf(
    receipts.filter(({ cancelled }) => !cancelled),
    sites,
  );

export const toCancelledLines = (receipts: Receipt[], sites: Site[]) =>
  linesOf(
    receipts.filter(({ cancelled }) => cancelled),
    sites,
  );

function worthInPaise(receipt: Receipt, item: Item, quantity: number): number {
  const value = valueInPaise(quantity, item.rate);
  return value + (receipt.registered ? gstInPaise(value, item.gst) : 0);
}

function linesOf(receipts: Receipt[], sites: Site[]): Line[] {
  const siteNames = new Map(sites.map((site) => [site.id, site.name]));
  return receipts.flatMap((receipt) =>
    receipt.items.map((item) => {
      const stock = roundQty(item.received - item.issued);
      const value = valueInPaise(item.received, item.rate);
      const total = worthInPaise(receipt, item, item.received);
      const issuedValue = worthInPaise(receipt, item, item.issued);
      return {
        receipt,
        item,
        siteName: siteNames.get(receipt.siteId) ?? '',
        stock,
        value,
        gst: total - value,
        total,
        issuedValue,
        stockValue: total - issuedValue,
      };
    }),
  );
}

export interface Filter {
  words: string;
  siteIds: string[];
  from: string;
  to: string;
}

export const NO_FILTER: Filter = { words: '', siteIds: [], from: '', to: '' };

export function filterLines(lines: Line[], { words, siteIds, from, to }: Filter): Line[] {
  const typed = words.trim().replace(/\s+/g, ' ').toLowerCase();
  const exact = /^".+"$/.test(typed) ? typed.slice(1, -1) : '';
  const exactKey = exact && materialKey(exact);
  return lines.filter(({ receipt, item, siteName }) => {
    if (siteIds.length > 0 && !siteIds.includes(receipt.siteId)) return false;
    if (from && receipt.receivedDate < from) return false;
    if (to && receipt.receivedDate > to) return false;
    const text = [
      receipt.mrlNo,
      siteName,
      receipt.poNo,
      receipt.billNo,
      receipt.invoiceNo,
      receipt.supplier,
      receipt.supplierGst,
      item.material,
      item.tcNo,
    ]
      .join(' ')
      .replace(/\s+/g, ' ')
      .toLowerCase();
    if (exact) return text.includes(exact) || materialKey(item.material) === exactKey;
    return typed.split(' ').every((word) => text.includes(word));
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
  const countSlips = (some: Line[]) => new Set(some.map(({ receipt }) => receipt.id)).size;
  return {
    ...totals,
    slips: countSlips(lines),
    slipsWithoutGst: countSlips(lines.filter(({ receipt }) => !receipt.registered)),
  };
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

export function findShortages(lines: Line[]) {
  return lines
    .filter(({ item }) => item.received < item.billQty)
    .map((line) => {
      const missing = roundQty(line.item.billQty - line.item.received);
      return { line, missing, value: worthInPaise(line.receipt, line.item, missing) };
    })
    .sort((a, b) => b.value - a.value);
}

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

export function sumByMonth(lines: Line[], changes: IssueChange[]) {
  const months = new Map<string, { month: string; received: number; issued: number }>();
  const at = (month: string) => {
    const totals = months.get(month) ?? { month, received: 0, issued: 0 };
    months.set(month, totals);
    return totals;
  };
  for (const { receipt, total } of lines) at(receipt.receivedDate.slice(0, 7)).received += total;
  for (const { change, line } of joinChanges(lines, changes)) {
    at(today(new Date(change.at)).slice(0, 7)).issued +=
      worthInPaise(line.receipt, line.item, change.newQty) -
      worthInPaise(line.receipt, line.item, change.oldQty);
  }
  const used = [...months.keys()].sort();
  const last = used.at(-1);
  if (!last) return [];
  for (let month = used[0]!; month < last; month = nextMonth(month)) at(month);
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month)).slice(-MONTHS_SHOWN);
}

export type SlipStatus = 'In stock' | 'Partly issued' | 'Used up';

export function statusOf(received: number, stock: number): SlipStatus {
  if (stock <= 0) return 'Used up';
  return stock < received ? 'Partly issued' : 'In stock';
}

const LOW_SHARE = 0.25;

export type StockStatus = 'In stock' | 'Low' | 'Used up';

export function reportStock(lines: Line[], allLines: Line[], materials: Material[]) {
  const limits = new Map(materials.map((material) => [material.key, material.limits]));
  const stockEverywhere = new Map(sumByMaterial(allLines).map(({ key, stock }) => [key, stock]));
  return sumByMaterial(lines).map((row) => {
    const limit = limits.get(materialKey(row.material))?.[row.unit.toLowerCase()];
    const isLow =
      limit === undefined
        ? row.stock / row.received < LOW_SHARE
        : (stockEverywhere.get(row.key) ?? row.stock) < limit;
    const status: StockStatus = row.stock <= 0 ? 'Used up' : isLow ? 'Low' : 'In stock';
    return { ...row, limit, status };
  });
}

export type StockRow = ReturnType<typeof reportStock>[number];

export function listCorrections(lines: Line[]) {
  return groupBySlip(lines)
    .flatMap((slip) => slip.receipt.history.map((entry) => ({ slip, entry })))
    .sort((a, b) => b.entry.at.localeCompare(a.entry.at));
}

export function groupBySlip(lines: Line[]) {
  return [...Map.groupBy(lines, (line) => line.receipt.id)].map(([id, group]) => ({
    id,
    receipt: group[0]!.receipt,
    siteName: group[0]!.siteName,
    lines: group,
    totals: sumLines(group),
    isShort: findShortages(group).length > 0,
    status: statusOf(
      group.reduce((sum, line) => sum + line.item.received, 0),
      group.reduce((sum, line) => sum + line.stock, 0),
    ),
  }));
}

export type Slip = ReturnType<typeof groupBySlip>[number];
