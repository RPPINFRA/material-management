import { describe, expect, it } from 'vitest';
import type { IssueChange, Item, Receipt, Site } from '../data/types';
import { newItem, newReceipt } from '../test/helpers';
import { formatMonth, formatShortPaise } from './format';
import {
  filterLines,
  findShortages,
  joinChanges,
  NO_FILTER,
  reportStock,
  sumByMaterial,
  sumByMonth,
  sumBySupplier,
  sumLines,
  toCancelledLines,
  toLines,
} from './report';

const sites: Site[] = ['North', 'South'].map((name) => ({
  id: name,
  name,
  nameKey: name.toLowerCase(),
  place: '',
}));

function slip(id: string, siteId: string, changes: Partial<Receipt>, item: Partial<Item> = {}) {
  const items = [{ ...newItem({ gst: 0 }), id: `${id}-1`, issued: 0, ...item }];
  const receipt: Receipt = {
    ...newReceipt(),
    id,
    siteId,
    mrlKey: id,
    createdAt: '2026-12-01T00:00:00.000Z',
    createdBy: '',
    cancelled: false,
    history: [],
    ...changes,
    items,
  };
  return receipt;
}

const change = (itemId: string, oldQty: number, newQty: number, at: string): IssueChange => ({
  id: `${itemId}${at}`,
  itemId,
  oldQty,
  newQty,
  at,
  byName: 'Ravi',
});

const lines = toLines(
  [
    slip('a', 'North', { receivedDate: '2026-09-10', supplier: 'One' }, { issued: 4 }),
    slip(
      'b',
      'South',
      { receivedDate: '2026-12-02', supplier: 'ONE ' },
      { material: 'ms pipe 50*3mm', billQty: 12 },
    ),
    slip('c', 'South', { receivedDate: '2026-12-03', supplier: 'Two' }, { unit: 'Kg', rate: 1 }),
  ],
  sites,
);

it('adds up a material across sites and spellings, but not across units', () => {
  expect(sumByMaterial(lines)).toMatchObject([
    { received: 20, issued: 4, stock: 16, stockValue: 160_000, sites: ['North', 'South'] },
    { unit: 'Kg', stock: 10, stockValue: 1_000 },
  ]);
});

it('adds up a supplier whatever the capitals', () => {
  expect(sumBySupplier(lines)).toMatchObject([
    { name: 'One', totals: { slips: 2, total: 200_000 } },
    { name: 'Two', totals: { slips: 1, total: 1_000 } },
  ]);
});

it('finds deliveries with less than the bill says', () => {
  expect(findShortages(lines)).toMatchObject([
    { line: { receipt: { id: 'b' } }, missing: 2, value: 20_000 },
  ]);
});

describe('by month', () => {
  const changes = [
    change('a-1', 0, 6, '2026-10-05T05:00:00.000Z'),
    change('a-1', 6, 4, '2026-10-31T20:00:00.000Z'),
    change('other', 0, 9, '2026-12-01T05:00:00.000Z'),
  ];

  it('puts corrections in the month they were made and fills the gaps', () => {
    expect(sumByMonth(lines, changes)).toEqual([
      { month: '2026-09', received: 100_000, issued: 0 },
      { month: '2026-10', received: 0, issued: 60_000 },
      { month: '2026-11', received: 0, issued: -20_000 },
      { month: '2026-12', received: 101_000, issued: 0 },
    ]);
    expect(sumByMonth([], [])).toEqual([]);
  });

  it('lists the changes of these lines, newest first', () => {
    expect(joinChanges(lines, changes).map(({ change }) => change.newQty)).toEqual([4, 6]);
  });
});

it('writes short amounts and months', () => {
  expect(formatShortPaise(15_000_000)).toBe('1.5 lakh');
  expect(formatShortPaise(2_500_000_000)).toBe('2.5 crore');
  expect(formatShortPaise(50_000)).toBe('500');
  expect(formatMonth('2026-12')).toBe('Dec 2026');
});

it('finds only the material in quotes, however it was spelled', () => {
  const lines = toLines(
    [
      slip('1', 'North', { billNo: '50 x 3' }, { material: 'MS Pipe 50 x 3 mm' }),
      slip('2', 'North', { billNo: '50 x 3' }, { material: 'MS Pipe 100 x 4.5 mm' }),
      slip('3', 'North', {}, { material: 'MS PIPE 50x3 MM' }),
    ],
    sites,
  );
  const find = (words: string) =>
    filterLines(lines, { ...NO_FILTER, words }).map(({ receipt }) => receipt.id);
  expect(find('ms pipe 50 x 3 mm')).toHaveLength(3);
  expect(find('"MS Pipe 50 x 3 mm"')).toEqual(['1', '3']);
  expect(find('')).toHaveLength(3);
});

it('leaves cancelled slips out of every total', () => {
  const receipts = [slip('1', 'North', {}), slip('2', 'North', { cancelled: true })];
  expect(toLines(receipts, sites).map(({ receipt }) => receipt.id)).toEqual(['1']);
  expect(toCancelledLines(receipts, sites).map(({ receipt }) => receipt.id)).toEqual(['2']);
});

it('calls a material low by its own limit, counted over all sites', () => {
  const all = toLines(
    [
      slip('1', 'North', {}, { material: 'Valve', issued: 9 }),
      slip('2', 'South', {}, { material: 'Valve', issued: 0 }),
      slip('3', 'North', {}, { material: 'Rod', issued: 9 }),
    ],
    sites,
  );
  const north = all.filter(({ receipt }) => receipt.siteId === 'North');
  const statusWith = (limits: Record<string, number>) =>
    reportStock(north, all, [{ key: 'valve', name: 'Valve', limits, limitsAt: '' }]).map(
      ({ material, status }) => `${material} ${status}`,
    );
  expect(statusWith({}).sort()).toEqual(['Rod Low', 'Valve Low']);
  expect(statusWith({ nos: 11 }).sort()).toEqual(['Rod Low', 'Valve In stock']);
  expect(statusWith({ nos: 12 }).sort()).toEqual(['Rod Low', 'Valve Low']);
});

it('counts GST in what is received, issued and left, to the paisa', () => {
  const lines = toLines(
    [
      slip('1', 'North', {}, { gst: 18, rate: 33.33, received: 7, issued: 3 }),
      slip('2', 'North', { registered: false }, { gst: 18, rate: 10, received: 5, issued: 5 }),
    ],
    sites,
  );
  const { total, issuedValue, stockValue, slips, slipsWithoutGst } = sumLines(lines);
  expect(total).toBe(27_531 + 5_000);
  expect(issuedValue + stockValue).toBe(total);
  expect([slips, slipsWithoutGst]).toEqual([2, 1]);
});
