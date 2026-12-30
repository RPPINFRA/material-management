import type { IssueChange, Material } from '../data/types';
import { formatDateTime, formatMonth, formatMrlNo } from './format';
import { roundQty } from './money';
import {
  findShortages,
  joinChanges,
  listCorrections,
  reportStock,
  statusOf,
  sumByMonth,
  sumBySite,
  sumBySupplier,
  sumLines,
  type Line,
  type Slip,
  type StockRow,
} from './report';
import { columnName, toXlsx, type Cell, type Row, type Sheet, type Style } from './xlsx';

const COMPANY = 'RPP Infra Projects Limited';
const BLUE = '0277C8';
const YELLOW = 'FFB300';
const GREEN = '13694C';
const RED = 'E50914';
const SLATE = '1E293B';
const MUTED = '556274';
const HAIRLINE = 'E2E8F0';
const WHITE = 'FFFFFF';

const LAKHS = (tail: string, sign = '') =>
  `[>=10000000]${sign}##\\,##\\,##\\,##0${tail};[>=100000]${sign}##\\,##\\,##0${tail};${sign}#,##0${tail}`;
const MONEY = LAKHS('.00');
const WHOLE = LAKHS('');
const DATE = 'dd.mm.yyyy';
const DATE_TIME = 'dd.mm.yyyy hh:mm';
const PERCENT = 'General"%"';

const DAY_MS = 86_400_000;
const INDIA_MS = 5.5 * 60 * 60 * 1000;
const toSerial = (ms: number) => ms / DAY_MS + 25_569;
const dateSerial = (date: string) => (date ? toSerial(Date.parse(`${date}T00:00:00Z`)) : '');

const STATUS: Record<string, Style> = {
  'In stock': { fill: 'DDF5E8', color: GREEN },
  'Partly issued': { fill: 'FFF1C9', color: '7D4300' },
  Low: { fill: 'FFF1C9', color: '7D4300' },
  'Used up': { fill: 'EDF1F7', color: MUTED },
};

type Kind = 'text' | 'date' | 'time' | 'money' | 'quantity' | 'percent' | 'share' | 'status';

interface Column<T> {
  title: string;
  width: number;
  kind?: Kind;
  read: (row: T) => string | number;
  style?: (row: T) => Style;
  hasTotal?: boolean;
}

const quantityFormat = (value: string | number) => (Number.isInteger(value) ? WHOLE : '#,##0.0##');

function kindStyle(kind: Kind, value: string | number): Style {
  if (kind === 'money') return { format: MONEY, align: 'right', indent: 1 };
  if (kind === 'quantity') return { format: quantityFormat(value), align: 'right', indent: 1 };
  if (kind === 'percent') return { format: PERCENT, align: 'right', indent: 1 };
  if (kind === 'share') return { format: '0%', align: 'right', indent: 1 };
  if (kind === 'date') return { format: DATE, align: 'center' };
  if (kind === 'time') return { format: DATE_TIME, align: 'center' };
  if (kind === 'status') return { align: 'center', bold: true, ...STATUS[value] };
  return { align: 'left', indent: 1 };
}

const isNumeric = (kind: Kind = 'text') => ['money', 'quantity', 'percent', 'share'].includes(kind);

function headerCells<T>(columns: Column<T>[]): Cell[] {
  return columns.map(({ title, kind = 'text' }) => ({
    value: title,
    style: {
      bold: true,
      color: WHITE,
      fill: SLATE,
      wrap: true,
      align: isNumeric(kind) ? 'right' : kind === 'text' ? 'left' : 'center',
      ...((isNumeric(kind) || kind === 'text') && { indent: 1 }),
    },
  }));
}

const bodyCells = <T>(columns: Column<T>[], row: T): Cell[] =>
  columns.map(({ kind = 'text', read, style }) => {
    const value = read(row);
    return { value, style: { line: HAIRLINE, ...kindStyle(kind, value), ...style?.(row) } };
  });

const FIRST_ROW = 5;

function listSheet<T>(
  options: Pick<Sheet, 'name' | 'color' | 'freeze'> & {
    note: string;
    columns: Column<T>[];
    rows: T[];
    bar?: string;
  },
): Sheet {
  const { name, color, note, columns, rows, bar } = options;
  const lastColumn = columnName(columns.length - 1);
  const lastRow = FIRST_ROW + rows.length - 1;
  const band = (value: string, style: Style): Cell[] =>
    columns.map((_, x) => ({ ...(x === 0 && { value }), style: { fill: color, ...style } }));
  const ink = color === YELLOW ? '3A2300' : WHITE;
  const hasTotals = columns.some((column) => column.hasTotal);
  const totals = columns.map((column, x): Cell => {
    const style: Style = { bold: true, fill: 'F3F6FA', line: 'B9C4D3' };
    if (x === 0)
      return {
        value: hasTotals ? 'Total of the rows shown' : `${rows.length} rows`,
        style: { ...style, indent: 1 },
      };
    if (!column.hasTotal) return { style };
    const letter = columnName(x);
    const sum = rows.reduce((total, row) => total + Number(column.read(row)), 0);
    return {
      value: roundQty(sum),
      formula: `SUBTOTAL(109,${letter}${FIRST_ROW}:${letter}${lastRow})`,
      style: { ...style, format: MONEY, align: 'right', indent: 1 },
    };
  });
  const barColumn = columns.findIndex(({ title }) => title === bar);
  return {
    name,
    color,
    widths: columns.map(({ width }) => width),
    rows: [
      { height: 34, cells: band(name, { bold: true, size: 18, color: ink, indent: 1 }) },
      { height: 22, cells: band(note, { color: ink, indent: 1 }) },
      { height: 24, cells: totals },
      { height: 34, cells: headerCells(columns) },
      ...rows.map((row): Row => ({ height: 21, cells: bodyCells(columns, row) })),
    ],
    freeze: options.freeze ?? `B${FIRST_ROW}`,
    filter: `A${FIRST_ROW - 1}:${lastColumn}${lastRow}`,
    repeatRow: FIRST_ROW - 1,
    ...(barColumn >= 0 && {
      dataBar: {
        range: `${columnName(barColumn)}${FIRST_ROW}:${columnName(barColumn)}${lastRow}`,
        color: '7FD9AB',
      },
    }),
  };
}

const missing = ({ item }: Line) => Math.max(0, roundQty(item.billQty - item.received));
const redIf = (isRed: boolean): Style => (isRed ? { color: RED, bold: true } : {});

const SLIP_COLUMNS: Column<Line>[] = [
  { title: 'MRL number', width: 24, read: (line) => formatMrlNo(line.receipt.mrlNo) },
  {
    title: 'Received date',
    width: 13,
    kind: 'date',
    read: (line) => dateSerial(line.receipt.receivedDate),
  },
  { title: 'Site', width: 18, read: (line) => line.siteName },
  { title: 'Supplier', width: 28, read: (line) => line.receipt.supplier },
  {
    title: 'Material',
    width: 28,
    read: (line) => line.item.material,
    style: () => ({ bold: true }),
  },
  { title: 'Unit', width: 9, read: (line) => line.item.unit },
  { title: 'Bill quantity', width: 12, kind: 'quantity', read: (line) => line.item.billQty },
  { title: 'Received quantity', width: 12, kind: 'quantity', read: (line) => line.item.received },
  {
    title: 'Short by',
    width: 10,
    kind: 'quantity',
    read: (line) => missing(line) || '',
    style: () => redIf(true),
  },
  { title: 'Issued', width: 12, kind: 'quantity', read: (line) => line.item.issued },
  {
    title: 'In stock',
    width: 12,
    kind: 'quantity',
    read: (line) => line.stock,
    style: () => ({ bold: true }),
  },
  {
    title: 'Status',
    width: 15,
    kind: 'status',
    read: (line) => statusOf(line.item.received, line.stock),
  },
  { title: 'Rate ₹', width: 13, kind: 'money', read: (line) => line.item.rate },
  {
    title: 'Material value ₹',
    width: 17,
    kind: 'money',
    read: (line) => line.value / 100,
    hasTotal: true,
  },
  {
    title: 'GST rate',
    width: 9,
    kind: 'percent',
    read: (line) => (line.receipt.registered ? line.item.gst : 0),
  },
  { title: 'GST ₹', width: 15, kind: 'money', read: (line) => line.gst / 100, hasTotal: true },
  {
    title: 'Total ₹',
    width: 17,
    kind: 'money',
    read: (line) => line.total / 100,
    style: () => ({ bold: true }),
    hasTotal: true,
  },
  { title: 'Bill number', width: 14, read: (line) => line.receipt.billNo },
  {
    title: 'Bill date',
    width: 13,
    kind: 'date',
    read: (line) => dateSerial(line.receipt.billDate),
  },
  { title: 'Invoice number', width: 16, read: (line) => line.receipt.invoiceNo },
  {
    title: 'Invoice date',
    width: 13,
    kind: 'date',
    read: (line) => dateSerial(line.receipt.invoiceDate),
  },
  { title: 'PO number', width: 14, read: (line) => line.receipt.poNo },
  { title: 'PO date', width: 13, kind: 'date', read: (line) => dateSerial(line.receipt.poDate) },
  { title: 'Supplier GST number', width: 21, read: (line) => line.receipt.supplierGst },
  { title: 'Place', width: 16, read: (line) => line.receipt.place },
  { title: 'Transport', width: 18, read: (line) => line.receipt.transport },
  { title: 'Unloading site', width: 18, read: (line) => line.receipt.unloading },
  { title: 'Test certificate', width: 17, read: (line) => line.item.tcNo },
  { title: 'Remarks', width: 28, read: (line) => line.item.remarks },
];

const STOCK_COLUMNS: Column<StockRow>[] = [
  { title: 'Material', width: 32, read: (row) => row.material, style: () => ({ bold: true }) },
  { title: 'Sites', width: 38, read: (row) => row.sites.join(', ') },
  { title: 'Unit', width: 9, read: (row) => row.unit },
  { title: 'Status', width: 14, kind: 'status', read: (row) => row.status },
  { title: 'Received', width: 13, kind: 'quantity', read: (row) => row.received },
  { title: 'Issued', width: 13, kind: 'quantity', read: (row) => row.issued },
  {
    title: 'In stock',
    width: 13,
    kind: 'quantity',
    read: (row) => row.stock,
    style: () => ({ bold: true }),
  },
  {
    title: 'Left',
    width: 16,
    kind: 'share',
    read: (row) => (row.received > 0 ? row.stock / row.received : 0),
  },
  { title: 'Low below', width: 13, kind: 'quantity', read: (row) => row.limit ?? '' },
  {
    title: 'Stock value ₹',
    width: 18,
    kind: 'money',
    read: (row) => row.stockValue / 100,
    hasTotal: true,
  },
];

const SHORT_COLUMNS: Column<ReturnType<typeof findShortages>[number]>[] = [
  {
    title: 'Material',
    width: 30,
    read: ({ line }) => line.item.material,
    style: () => ({ bold: true }),
  },
  { title: 'Supplier', width: 28, read: ({ line }) => line.receipt.supplier },
  { title: 'MRL number', width: 17, read: ({ line }) => formatMrlNo(line.receipt.mrlNo) },
  { title: 'Bill number', width: 14, read: ({ line }) => line.receipt.billNo },
  {
    title: 'Received date',
    width: 13,
    kind: 'date',
    read: ({ line }) => dateSerial(line.receipt.receivedDate),
  },
  { title: 'Site', width: 18, read: ({ line }) => line.siteName },
  { title: 'Unit', width: 9, read: ({ line }) => line.item.unit },
  { title: 'Billed', width: 12, kind: 'quantity', read: ({ line }) => line.item.billQty },
  { title: 'Received', width: 12, kind: 'quantity', read: ({ line }) => line.item.received },
  {
    title: 'Missing',
    width: 12,
    kind: 'quantity',
    read: (row) => row.missing,
    style: () => redIf(true),
  },
  {
    title: 'Missing value ₹',
    width: 18,
    kind: 'money',
    read: (row) => row.value / 100,
    style: () => redIf(true),
    hasTotal: true,
  },
];

const difference = ({ change }: { change: IssueChange }) => roundQty(change.newQty - change.oldQty);

const ISSUE_COLUMNS: Column<ReturnType<typeof joinChanges>[number]>[] = [
  {
    title: 'When',
    width: 24,
    kind: 'time',
    read: ({ change }) => toSerial(Date.parse(change.at) + INDIA_MS),
  },
  { title: 'Site', width: 18, read: ({ line }) => line.siteName },
  {
    title: 'Material',
    width: 30,
    read: ({ line }) => line.item.material,
    style: () => ({ bold: true }),
  },
  { title: 'MRL number', width: 17, read: ({ line }) => formatMrlNo(line.receipt.mrlNo) },
  { title: 'Unit', width: 9, read: ({ line }) => line.item.unit },
  {
    title: 'Change',
    width: 12,
    kind: 'quantity',
    read: difference,
    style: (row) => ({
      format: '+#,##0.###;-#,##0.###',
      ...(Number.isInteger(difference(row)) && { format: '+#,##0;-#,##0' }),
      ...redIf(difference(row) < 0),
      bold: true,
    }),
  },
  { title: 'Issued in total', width: 14, kind: 'quantity', read: ({ change }) => change.newQty },
  { title: 'Received', width: 13, kind: 'quantity', read: ({ line }) => line.item.received },
  { title: 'Changed by', width: 24, read: ({ change }) => change.byName },
];

interface Correction {
  slip: Slip;
  at: string;
  byName: string;
  kind: string;
  reason: string;
  change: { what: string; before: string; after: string };
}

const CORRECTION_COLUMNS: Column<Correction>[] = [
  { title: 'When', width: 24, kind: 'time', read: ({ at }) => toSerial(Date.parse(at) + INDIA_MS) },
  { title: 'MRL number', width: 17, read: ({ slip }) => formatMrlNo(slip.receipt.mrlNo) },
  { title: 'Site', width: 18, read: ({ slip }) => slip.siteName },
  { title: 'What was done', width: 16, read: ({ kind }) => kind, style: () => ({ bold: true }) },
  { title: 'Field', width: 32, read: ({ change }) => change.what },
  { title: 'Before', width: 30, read: ({ change }) => change.before },
  { title: 'After', width: 30, read: ({ change }) => change.after },
  { title: 'Reason', width: 30, read: ({ reason }) => reason },
  { title: 'Changed by', width: 22, read: ({ byName }) => byName },
];

const KINDS = { corrected: 'Corrected', cancelled: 'Cancelled', restored: 'Restored' };

const toCorrections = (lines: Line[]): Correction[] =>
  listCorrections(lines).flatMap(({ slip, entry }) =>
    (entry.changes.length > 0 ? entry.changes : [{ what: '', before: '', after: '' }]).map(
      (change) => ({ ...entry, slip, change, kind: KINDS[entry.kind] }),
    ),
  );

export interface ReportScope {
  sites: string;
  dates: string;
  words: string;
}

const describeScope = ({ sites, dates, words }: ReportScope) =>
  [sites, dates, words && `Search: ${words}`].filter(Boolean).join('  |  ');

function summarySheet(
  lines: Line[],
  changes: IssueChange[],
  scope: ReportScope,
  madeAt: Date,
  logo: Uint8Array,
): Sheet {
  const totals = sumLines(lines);
  const rows: Row[] = [];
  const merges: string[] = [];
  const add = (cells: Cell[], height = 21) => rows.push({ height, cells: [{}, ...cells] });
  const band = (value: string, style: Style, height: number) => {
    add(
      Array.from({ length: 5 }, (_, x) => ({
        ...(x === 0 && { value }),
        style: { fill: SLATE, color: WHITE, indent: 7, ...style },
      })),
      height,
    );
    merges.push(`B${rows.length}:F${rows.length}`);
  };
  band(COMPANY, { bold: true, size: 20 }, 36);
  band('Material received report', { size: 12, color: 'CBD5E1' }, 24);
  add([], 10);
  for (const [label, value] of [
    ['Sites', scope.sites],
    ['Received', scope.dates],
    ...(scope.words ? [['Search', scope.words]] : []),
    ['Made on', formatDateTime(madeAt.toISOString())],
  ]) {
    add([
      { value: label, style: { color: MUTED, indent: 1 } },
      { value, style: { bold: true } },
    ]);
    merges.push(`C${rows.length}:F${rows.length}`);
  }
  add([], 10);

  const cards = [
    ['Material received', totals.total, BLUE, WHITE],
    ['Issued', totals.issuedValue, YELLOW, '3A2300'],
    ['Still in stock', totals.stockValue, GREEN, WHITE],
    ['Material before GST', totals.value, 'E2E8F0', SLATE],
    ['GST', totals.gst, SLATE, WHITE],
  ] as const;
  add(
    cards.map(([label, , fill, color]) => ({ value: label, style: { fill, color, indent: 1 } })),
    26,
  );
  add(
    cards.map(([, paise, fill, color]) => ({
      value: paise / 100,
      style: {
        fill,
        color,
        bold: true,
        size: 16,
        format: LAKHS('', '"₹ "'),
        align: 'left',
        indent: 1,
      },
    })),
    34,
  );
  add([], 14);
  const chartTop = rows.length;
  const CHART_ROWS = 14;
  for (let row = 0; row < CHART_ROWS; row++) add([]);
  add([], 14);

  const table = <T>(title: string, columns: Column<T>[], data: T[]): [number, number] => {
    add([{ value: title, style: { bold: true, size: 13 } }], 26);
    add(headerCells(columns), 24);
    const first = rows.length + 1;
    for (const row of data) add(bodyCells(columns, row));
    const last = rows.length;
    add(
      columns.map((column, x) => {
        const style: Style = { bold: true, fill: 'F3F6FA' };
        if (x === 0) return { value: 'Total', style: { ...style, indent: 1 } };
        const letter = columnName(x + 1);
        const sum = data.reduce((total, row) => total + Number(column.read(row)), 0);
        return {
          value: roundQty(sum),
          formula: `SUM(${letter}${first}:${letter}${last})`,
          style: { ...style, ...kindStyle(column.kind ?? 'text', sum) },
        };
      }),
      24,
    );
    add([], 14);
    return [first, last];
  };
  type Group = { name: string; totals: ReturnType<typeof sumLines> };
  const money = (title: string, read: (group: Group) => number): Column<Group> => ({
    title,
    width: 0,
    kind: 'money',
    read: (group) => read(group) / 100,
  });
  const name = (title: string): Column<Group> => ({
    title,
    width: 0,
    read: (group) => group.name,
    style: () => ({ bold: true }),
  });
  const slips: Column<Group> = {
    title: 'Slips',
    width: 0,
    kind: 'quantity',
    read: (group) => group.totals.slips,
  };
  table<Group>(
    'Sites',
    [
      name('Site'),
      slips,
      money('Received ₹', (group) => group.totals.total),
      money('Issued ₹', (group) => group.totals.issuedValue),
      money('In stock ₹', (group) => group.totals.stockValue),
    ],
    sumBySite(lines),
  );
  table<Group>(
    'Suppliers',
    [
      name('Supplier'),
      slips,
      money('Material ₹', (group) => group.totals.value),
      money('GST ₹', (group) => group.totals.gst),
      money('Total ₹', (group) => group.totals.total),
    ],
    sumBySupplier(lines),
  );
  const months = sumByMonth(lines, changes);
  const [first, last] = table(
    'Value by month',
    [
      {
        title: 'Month',
        width: 0,
        read: ({ month }) => formatMonth(month),
        style: () => ({ bold: true }),
      },
      { title: 'Received ₹', width: 0, kind: 'money', read: ({ received }) => received / 100 },
      { title: 'Issued ₹', width: 0, kind: 'money', read: ({ issued }) => issued / 100 },
    ],
    months,
  );

  return {
    name: 'Summary',
    color: BLUE,
    widths: [2, 28, 22, 22, 22, 24],
    rows,
    merges,
    isPortrait: true,
    logo,
    chart: {
      title: 'Value by month',
      from: [1, chartTop],
      to: [6, chartTop + CHART_ROWS],
      labels: { at: `B${first}:B${last}`, values: months.map(({ month }) => formatMonth(month)) },
      series: [
        {
          name: { at: `C${first - 1}`, values: ['Received ₹'] },
          values: {
            at: `C${first}:C${last}`,
            values: months.map(({ received }) => received / 100),
          },
          color: BLUE,
        },
        {
          name: { at: `D${first - 1}`, values: ['Issued ₹'] },
          values: { at: `D${first}:D${last}`, values: months.map(({ issued }) => issued / 100) },
          color: YELLOW,
        },
      ],
      format: WHOLE,
    },
  };
}

export interface WorkbookData {
  lines: Line[];
  allLines: Line[];
  cancelled: Line[];
  changes: IssueChange[];
  materials: Material[];
  scope: ReportScope;
}

export function createWorkbook(
  { lines, allLines, cancelled, changes, materials, scope }: WorkbookData,
  logo: Uint8Array,
  madeAt = new Date(),
): Uint8Array<ArrayBuffer> {
  const note = describeScope(scope);
  const shortages = findShortages(lines);
  const history = joinChanges(lines, changes);
  const corrections = toCorrections([...lines, ...cancelled]);
  const sheets = [
    summarySheet(lines, changes, scope, madeAt, logo),
    listSheet({ name: 'Slips', color: BLUE, note, columns: SLIP_COLUMNS, rows: lines }),
    listSheet({
      name: 'Stock',
      color: GREEN,
      note,
      columns: STOCK_COLUMNS,
      rows: reportStock(lines, allLines, materials),
      bar: 'Left',
    }),
    ...(shortages.length > 0
      ? [
          listSheet({
            name: 'Received short',
            color: RED,
            note,
            columns: SHORT_COLUMNS,
            rows: shortages,
          }),
        ]
      : []),
    ...(history.length > 0
      ? [
          listSheet({
            name: 'Issue history',
            color: YELLOW,
            note,
            columns: ISSUE_COLUMNS,
            rows: history,
          }),
        ]
      : []),
    ...(corrections.length > 0
      ? [
          listSheet({
            name: 'Corrections',
            color: '64748B',
            note,
            columns: CORRECTION_COLUMNS,
            rows: corrections,
          }),
        ]
      : []),
  ];
  return toXlsx(sheets, `${COMPANY}, material received report`, madeAt);
}
