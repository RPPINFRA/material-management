import { strFromU8, unzipSync } from 'fflate';
import { expect, it } from 'vitest';
import type { Receipt } from '../data/types';
import { newItem, newReceipt } from '../test/helpers';
import { toLines } from './report';
import { createWorkbook } from './workbook';

const receipt: Receipt = {
  ...newReceipt({ supplier: 'Pipes & <Sons>\u0007' }),
  id: 'r1',
  siteId: 's1',
  mrlNo: 'MRL/001',
  mrlKey: 'mrl/001',
  createdAt: '2026-12-28T00:00:00.000Z',
  createdBy: '',
  cancelled: false,
  history: [
    {
      id: 'h1',
      at: '2026-12-28T07:00:00.000Z',
      byName: 'Ravi',
      kind: 'corrected',
      reason: 'Read again',
      changes: [{ what: 'Bill number', before: '7', after: '1' }],
    },
  ],
  items: [
    { ...newItem({ material: '=1+1', billQty: 12 }), id: 'i1', issued: 4 },
    { ...newItem({ material: 'Valve', gst: 5.5 }), id: 'i2', issued: 0 },
  ],
};
const lines = toLines([receipt], [{ id: 's1', name: 'North', nameKey: 'north', place: '' }]);
const change = {
  id: 'c1',
  itemId: 'i1',
  oldQty: 0,
  newQty: 4,
  at: '2026-12-28T06:00:00Z',
  byName: 'Ravi',
};
const scope = { sites: 'North', dates: 'Any date', words: '' };

function open(changes = [change], only = lines) {
  const files = unzipSync(
    createWorkbook(
      { lines: only, allLines: only, cancelled: [], materials: [], changes, scope },
      new Uint8Array([1]),
    ),
  );
  return Object.fromEntries(Object.entries(files).map(([path, data]) => [path, strFromU8(data)]));
}

it('writes a sheet for each report and valid XML', () => {
  const files = open();
  const names = [...files['xl/workbook.xml']!.matchAll(/<sheet name="([^"]+)"/g)].map((m) => m[1]);
  expect(names).toEqual([
    'Summary',
    'Slips',
    'Stock',
    'Received short',
    'Issue history',
    'Corrections',
  ]);
  for (const [path, xml] of Object.entries(files)) {
    if (path.endsWith('.png')) continue;
    const parsed = new DOMParser().parseFromString(xml, 'application/xml');
    expect(parsed.querySelector('parsererror'), path).toBeNull();
  }
});

it('keeps typed text as text, and dates and amounts as numbers', () => {
  const slips = open()['xl/worksheets/sheet2.xml']!;
  expect(slips).toContain('>=1+1</t>');
  expect(slips).not.toContain('<f>1+1');
  expect(slips).toContain('Pipes &amp; &lt;Sons&gt;</t>');
  expect(slips).toMatch(/<c r="B5" s="\d+"><v>46384<\/v>/);
  expect(slips).toMatch(/<f>SUBTOTAL\(109,Q5:Q6\)<\/f><v>2235<\/v>/);
});

it('leaves out the sheets that would be empty', () => {
  const files = open([], lines.slice(1));
  expect(files['xl/workbook.xml']).not.toContain('Received short');
  expect(files['xl/workbook.xml']).not.toContain('Issue history');
});
