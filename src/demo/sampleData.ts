import type { IssueChange, Item, Receipt, Site } from '../data/types';
import { materialKey } from '../lib/materialKey';
import { roundQty } from '../lib/money';

const SITES = [
  ['BHEL (Varanasi)', 'Varanasi'],
  ['BHEL (Kodarma)', 'Kodarma'],
  ['NWS', ''],
  ['AWS', ''],
] as const;
const SUPPLIERS = [
  ['Sample Steel Traders', '33AAAAA0001A1Z8'],
  ['Demo Pipes and Fittings', '33AAAAA0002A1Z7'],
  ['Example Cement Agency', '29AAAAA0003A1ZV'],
  ['Test Hardware Stores', ''],
] as const;
const MATERIALS = [
  ['MS Pipe 50 x 3 mm', 'mts', 1450, 60, 1],
  ['MS Pipe 100 x 4.5 mm', 'mts', 4280, 40, 1],
  ['GI Pipe 25 mm', 'mts', 890, 80, 1],
  ['Gate valve 50 mm', 'nos', 1850, 12, 1],
  ['TMT Bar 12 mm', 'Kg', 62.5, 2400, 0],
  ['TMT Bar 16 mm', 'Kg', 61.75, 3200, 0],
  ['MS Plate 10 mm', 'Kg', 68.4, 1800, 0],
  ['Cement OPC 53', 'MT', 7700, 15, 2],
  ['Binding wire', 'Kg', 78, 100, 3],
  ['Welding rod 3.15 mm', 'Kg', 128, 125, 3],
] as const;
const LIMITED = 'Welding rod 3.15 mm';
const SLIPS_PER_SITE = 18;
const DAYS_BETWEEN_SLIPS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
    return state / 0x80000000;
  };
}

function financialYear(date: string): string {
  const year = Number(date.slice(2, 4)) - (Number(date.slice(5, 7)) < 4 ? 1 : 0);
  return `${year}-${year + 1}`;
}

function addCorrections(receipts: Receipt[]) {
  const corrected = receipts.at(-2);
  const wrong = receipts.find(({ items }) => items.every(({ issued }) => issued === 0));
  if (corrected) {
    corrected.transport = 'TN 30 AB 1234';
    corrected.history = [
      {
        id: `${corrected.id}-change-1`,
        at: new Date(Date.parse(corrected.createdAt) + 3_600_000).toISOString(),
        byName: corrected.createdBy,
        kind: 'corrected',
        reason: 'Read the bill again',
        changes: [{ what: 'Bill number', before: '2017', after: corrected.billNo }],
      },
    ];
  }
  if (wrong) {
    wrong.cancelled = true;
    wrong.history = [
      {
        id: `${wrong.id}-change-1`,
        at: new Date(Date.parse(wrong.createdAt) + 7_200_000).toISOString(),
        byName: wrong.createdBy,
        kind: 'cancelled',
        reason: 'Entered at the wrong site',
        changes: [],
      },
    ];
  }
}

export function createSampleData(now: Date) {
  const random = createRandom(7);
  const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]!;
  const sites: Site[] = SITES.map(([name, place], index) => ({
    id: `site-${index + 1}`,
    name,
    nameKey: name.toLowerCase(),
    place,
  }));
  const receipts: Receipt[] = [];
  const issueLog: IssueChange[] = [];

  for (const [siteIndex, site] of sites.entries()) {
    const numbers = new Map<string, number>();
    for (let index = 0; index < SLIPS_PER_SITE; index++) {
      const daysAgo = (SLIPS_PER_SITE - 1 - index) * DAYS_BETWEEN_SLIPS + siteIndex * 3 + 1;
      const createdAt = new Date(now.getTime() - daysAgo * DAY_MS);
      const receivedDate = createdAt.toISOString().slice(0, 10);
      const year = financialYear(receivedDate);
      const number = (numbers.get(year) ?? 0) + 1;
      numbers.set(year, number);
      const mrlNo = `MRL/${String(number).padStart(3, '0')}/${year}`;
      const id = `${site.id}-slip-${index + 1}`;

      const first = pick(MATERIALS);
      const supplierIndex = first[4];
      const [supplier, supplierGst] = SUPPLIERS[supplierIndex];
      const others = MATERIALS.filter((other) => other !== first && other[4] === supplierIndex);
      const materials = random() < 0.4 && others.length > 0 ? [first, pick(others)] : [first];

      const items = materials.map(([material, unit, rate, usual], itemIndex): Item => {
        const billQty = Math.max(1, Math.round(usual * (0.6 + random() * 0.8)));
        const isShort = random() < 0.12;
        const received = isShort ? Math.floor(billQty * (0.85 + random() * 0.1)) : billQty;
        const itemId = `${id}-item-${itemIndex + 1}`;
        const target = Math.floor(received * Math.min(1, (daysAgo / 200) * (0.6 + random())));
        let issued = 0;
        for (let step = 1; issued < target; step++) {
          const at = new Date(createdAt.getTime() + step * 9 * DAY_MS);
          if (at > now) break;
          const next = Math.min(target, issued + Math.ceil(received * (0.2 + random() * 0.3)));
          issueLog.push({
            id: `${itemId}-issue-${step}`,
            itemId,
            oldQty: issued,
            newQty: next,
            at: at.toISOString(),
            byName: `${site.name} store`,
          });
          issued = next;
        }
        return {
          id: itemId,
          material,
          unit,
          billQty,
          received: roundQty(received),
          rate: roundQty(rate * (0.97 + random() * 0.08)),
          gst: supplierGst ? 18 : 0,
          issued,
          tcNo: unit === 'Kg' ? `TC-${1000 + index}` : '',
          remarks: isShort ? 'Short delivery' : '',
        };
      });

      receipts.push({
        id,
        siteId: site.id,
        mrlNo,
        mrlKey: mrlNo.toLowerCase(),
        receivedDate,
        place: site.place,
        billNo: `${2000 + receipts.length}`,
        billDate: receivedDate,
        invoiceNo: `INV-${4100 + receipts.length}`,
        invoiceDate: receivedDate,
        poNo: `${500 + Math.floor(receipts.length / 2)}`,
        poDate: '',
        supplier,
        registered: supplierGst !== '',
        supplierGst,
        transport: '',
        unloading: '',
        createdAt: createdAt.toISOString(),
        createdBy: `${site.name} store`,
        items,
        cancelled: false,
        history: [],
      });
    }
  }
  addCorrections(receipts);
  const materials = MATERIALS.map(([name, unit]) => ({
    key: materialKey(name),
    name,
    limits: name === LIMITED ? { [unit.toLowerCase()]: 500 } : {},
    limitsAt: name === LIMITED ? now.toISOString() : '',
  }));
  return { sites, receipts, materials, issueLog };
}
