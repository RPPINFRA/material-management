import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { ThermalReceiptCard } from '../components/opensource-ui/thermal-receipt-card';
import { formatQty, formatWholeRupees } from '../lib/format';
import { useCountUp } from './scenes';

export const WALL = {
  size: { width: 2560, height: 1420 },
  boards: {
    total: { x: 0, y: 0, width: 1080, height: 720 },
    sites: { x: 1140, y: 0, width: 660, height: 720 },
    short: { x: 1860, y: 0, width: 700, height: 720 },
    history: { x: 0, y: 780, width: 1080, height: 640 },
    stock: { x: 1140, y: 780, width: 660, height: 640 },
    report: { x: 1860, y: 780, width: 700, height: 640 },
  },
} as const;

export type BoardName = keyof typeof WALL.boards;

export const STOCK_LEFT = 340;
export const STOCK_TOTAL = 900;

const POP = { type: 'spring', stiffness: 260, damping: 24 } as const;

interface BoardLook {
  name: BoardName;
  isActive: boolean;
  isDim: boolean;
}

function Board({
  name,
  isDim,
  className = '',
  children,
}: BoardLook & { className?: string; children: ReactNode }) {
  const { x, y, width, height } = WALL.boards[name];
  return (
    <motion.div
      className={`absolute ${className}`}
      style={{ left: x, top: y, width, height }}
      initial={false}
      animate={{ opacity: isDim ? 0.22 : 1 }}
      transition={{ duration: 0.7 }}
    >
      {children}
    </motion.div>
  );
}

const Panel = ({ children }: { children: ReactNode }) => (
  <div className="tour-board grid size-full content-between gap-5 p-10 text-neutral-900">
    {children}
  </div>
);

const Heading = ({ children }: { children: ReactNode }) => (
  <p className="text-[2.1rem] leading-tight font-semibold tracking-tight">{children}</p>
);

const ARRIVALS = [
  { slip: 'MRL/019/26-27', site: 'NWS', paise: 1_17_960_00 },
  { slip: 'MRL/019/26-27', site: 'BHEL (Kodarma)', paise: 84_174_00 },
  { slip: 'MRL/020/26-27', site: 'AWS', paise: 2_08_350_00 },
  { slip: 'MRL/020/26-27', site: 'BHEL (Varanasi)', paise: 62_730_00 },
];
const START_PAISE = 1_04_51_288_00;
const START_STOCK_PAISE = 33_89_422_00;

export function TotalBoard(look: BoardLook) {
  const isStill = Boolean(useReducedMotion());
  const [count, setCount] = useState(0);
  const { isActive } = look;
  useEffect(() => {
    if (!isActive) return;
    const timer = setInterval(() => setCount((current) => current + 1), 2100);
    return () => clearInterval(timer);
  }, [isActive]);
  const added = Array.from({ length: count }, (_, index) => ARRIVALS[index % ARRIVALS.length]!);
  const arrived = useCountUp(added.reduce((sum, { paise }) => sum + paise, 0));
  const latest = added.at(-1);
  return (
    <Board {...look} className="grid grid-rows-[1.45fr_1fr] gap-5">
      <div className="mesh mesh-received grid content-between rounded-[2.75rem] p-12">
        <div className="flex h-20 items-start justify-end">
          <AnimatePresence mode="popLayout">
            {latest && (
              <motion.span
                key={count}
                initial={isStill ? false : { opacity: 0, x: 220, y: -90, rotate: 9 }}
                animate={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
                exit={{ opacity: 0, y: 120, scale: 0.6 }}
                transition={POP}
                className="grid rounded-3xl bg-[#faf8f2] px-7 py-4 text-[#1e293b] shadow-[0_30px_60px_-24px_rgba(0,20,60,0.7)]"
              >
                <span className="text-2xl font-semibold">+ ₹{formatWholeRupees(latest.paise)}</span>
                <span className="text-lg">
                  {latest.slip}, {latest.site}
                </span>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <p>
          <span className="block text-[7rem] leading-none font-semibold tracking-[-0.045em] tabular-nums">
            ₹{formatWholeRupees(START_PAISE + arrived)}
          </span>
          <span className="mt-4 block text-3xl">of material received</span>
        </p>
      </div>
      <div className="grid grid-cols-[1.5fr_1fr] gap-5">
        <div className="mesh mesh-issued grid content-end rounded-[2.5rem] p-10">
          <span className="text-6xl font-semibold tracking-[-0.03em]">₹70,61,866</span>
          <span className="mt-2 text-2xl">issued</span>
        </div>
        <div className="mesh mesh-stock grid content-end rounded-[2.5rem] p-10">
          <span className="text-5xl font-semibold tracking-[-0.03em]">
            ₹{formatWholeRupees(START_STOCK_PAISE + arrived)}
          </span>
          <span className="mt-2 text-2xl">still in stock</span>
        </div>
      </div>
    </Board>
  );
}

const SITES = [
  { name: 'BHEL', lakhs: 52.4, subs: [['Varanasi', 30.1] as const, ['Kodarma', 22.3] as const] },
  { name: 'NWS', lakhs: 31.6, subs: [] },
  { name: 'AWS', lakhs: 20.5, subs: [] },
];

function SiteBar({ name, lakhs, isSub = false }: { name: string; lakhs: number; isSub?: boolean }) {
  return (
    <div className={isSub ? 'pl-10' : ''}>
      <p
        className={`flex justify-between ${isSub ? 'text-2xl text-neutral-700' : 'text-[1.9rem] font-semibold'}`}
      >
        <span>{name}</span>
        <span className="tabular-nums">₹{lakhs} lakh</span>
      </p>
      <span className="mt-3 block h-4 rounded-full bg-neutral-200">
        <motion.span
          className="block h-full rounded-full fill-received"
          initial={{ width: 0 }}
          animate={{ width: `${(lakhs / 55) * 100}%` }}
          transition={{ duration: 1, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
        />
      </span>
    </div>
  );
}

export function SitesBoard(look: BoardLook) {
  const isStill = Boolean(useReducedMotion());
  return (
    <Board {...look}>
      <Panel>
        <Heading>Sites</Heading>
        {SITES.map(({ name, lakhs, subs }) => (
          <div key={name}>
            <SiteBar name={name} lakhs={lakhs} />
            <AnimatePresence initial={false}>
              {!look.isDim && subs.length > 0 && (
                <motion.div
                  initial={isStill ? false : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.8, delay: 1.1, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="grid gap-5 pt-6">
                    {subs.map(([sub, value]) => (
                      <SiteBar key={sub} name={sub} lakhs={value} isSub />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </Panel>
    </Board>
  );
}

const SHORTAGES = [
  { material: 'MS Plate 10 mm', site: 'BHEL (Kodarma)', missing: '292 Kg', rupees: '23,157' },
  { material: 'MS Pipe 100 x 4.5 mm', site: 'NWS', missing: '5 mts', rupees: '25,622' },
  { material: 'TMT Bar 16 mm', site: 'AWS', missing: '253 Kg', rupees: '19,058' },
];

export function ShortBoard(look: BoardLook) {
  const isStill = Boolean(useReducedMotion());
  return (
    <Board {...look}>
      <Panel>
        <Heading>Received less than billed</Heading>
        <ul className="grid gap-5">
          {SHORTAGES.map(({ material, site, missing, rupees }, index) => (
            <li
              key={material}
              className="relative grid grid-cols-[1fr_auto] items-center gap-x-6 rounded-3xl bg-neutral-100 px-7 py-6"
            >
              <span>
                <span className="block text-[1.65rem] font-semibold">{material}</span>
                <span className="block text-xl text-neutral-600">{site}</span>
              </span>
              <span className="text-3xl font-semibold tabular-nums">₹{rupees}</span>
              <AnimatePresence>
                {look.isActive && (
                  <motion.span
                    initial={isStill ? false : { scale: 3, rotate: -28, opacity: 0 }}
                    animate={{ scale: 1, rotate: -8, opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{
                      type: 'spring',
                      stiffness: 420,
                      damping: 24,
                      delay: 1 + index * 0.35,
                    }}
                    className="absolute -top-5 right-5 rounded-xl border-4 border-[#e50914] bg-[#fff] px-4 py-1 text-2xl font-bold text-[#e50914] uppercase"
                  >
                    {missing} short
                  </motion.span>
                )}
              </AnimatePresence>
            </li>
          ))}
        </ul>
        <div className="mt-2 rounded-3xl bg-[#e50914] px-8 py-7 text-[#fff]">
          <span className="block text-6xl font-semibold tracking-[-0.03em] tabular-nums">
            ₹67,837
          </span>
          <span className="mt-1 block text-2xl">to ask your suppliers about</span>
        </div>
      </Panel>
    </Board>
  );
}

export function StockBoard({
  limit,
  isLow,
  ...look
}: BoardLook & { limit: number; isLow: boolean }) {
  const percent = (quantity: number) => `${(quantity / STOCK_TOTAL) * 100}%`;
  return (
    <Board {...look}>
      <Panel>
        <div className="flex items-start justify-between">
          <span>
            <Heading>Welding rod 3.15 mm</Heading>
            <span className="text-xl text-neutral-600">BHEL, NWS and AWS together</span>
          </span>
          <motion.span
            key={String(isLow)}
            initial={{ scale: 1.5 }}
            animate={{ scale: 1 }}
            transition={POP}
            className={`rounded-full px-6 py-2 text-2xl font-semibold ${isLow ? 'bg-[#ffb300] text-[#3a2000]' : 'bg-emerald-50 text-emerald-800'}`}
          >
            {isLow ? 'Low' : 'In stock'}
          </motion.span>
        </div>
        <div className="grid grid-cols-[1fr_auto] items-end gap-10">
          <div className="relative h-[25rem] overflow-hidden rounded-[2.2rem] bg-neutral-200">
            <motion.div
              className={`mesh ${isLow ? 'mesh-issued' : 'mesh-stock'} absolute! inset-x-0 bottom-0`}
              initial={false}
              animate={{ height: percent(STOCK_LEFT) }}
            />
            <motion.div
              className="absolute inset-x-0 border-t-4 border-dashed border-[#e50914]"
              initial={false}
              animate={{ bottom: percent(limit) }}
              transition={{ type: 'spring', stiffness: 400, damping: 34 }}
            >
              <span
                className={`absolute left-6 rounded-full bg-[#e50914] px-4 py-1 text-xl font-semibold text-[#fff] ${limit > STOCK_TOTAL * 0.85 ? 'top-2' : 'bottom-2'}`}
              >
                Your limit, {limit} Kg
              </span>
            </motion.div>
          </div>
          <p className="pb-4">
            <span className="block text-7xl font-semibold tracking-[-0.04em]">{STOCK_LEFT}</span>
            <span className="text-2xl">Kg left</span>
          </p>
        </div>
      </Panel>
    </Board>
  );
}

const EVENTS = [
  { color: 'bg-issued', what: '40 Kg of Welding rod issued', who: 'BHEL store', when: '9:12 am' },
  {
    color: 'bg-received',
    what: 'Bill number 2017 became 2071',
    who: 'NWS store',
    when: '10:40 am',
  },
  { color: 'bg-issued', what: '6 nos of Gate valve issued', who: 'AWS store', when: '11:05 am' },
  {
    color: 'bg-alarm',
    what: 'MRL/018/26-27 cancelled: entered twice',
    who: 'NWS store',
    when: '3:30 pm',
  },
];

export function HistoryBoard(look: BoardLook) {
  const isStill = Boolean(useReducedMotion());
  return (
    <Board {...look}>
      <Panel>
        <Heading>History, today</Heading>
        <ol className="relative grid gap-8 pb-3 pl-12">
          <span className="absolute top-4 bottom-4 left-[0.7rem] w-1 rounded-full bg-neutral-200" />
          {EVENTS.map(({ color, what, who, when }, index) => (
            <motion.li
              key={what}
              className="relative"
              initial={false}
              animate={
                look.isActive && !isStill ? { x: [80, 0], opacity: [0, 1] } : { x: 0, opacity: 1 }
              }
              transition={{ duration: 0.6, delay: 0.7 + index * 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              <span
                className={`absolute top-2.5 -left-12 size-6 rounded-full shadow-[0_0_0_6px_var(--color-surface)] ${color}`}
              />
              <span className="block text-[1.8rem] leading-tight font-semibold">{what}</span>
              <span className="text-xl text-neutral-600">
                {who}, {when}
              </span>
            </motion.li>
          ))}
        </ol>
      </Panel>
    </Board>
  );
}

const SHEET_BARS = [46, 62, 78, 58, 88, 70];

export function ReportBoard(look: BoardLook) {
  const isStill = Boolean(useReducedMotion());
  const isOpen = look.isActive || isStill;
  return (
    <Board {...look}>
      <div className="tour-board relative size-full overflow-hidden p-10 text-neutral-900">
        <Heading>Reports</Heading>
        <motion.div
          className="absolute top-28 left-10 w-[25rem] overflow-hidden rounded-2xl bg-[#fff] text-[#1e293b] shadow-[0_40px_80px_-30px_rgba(15,23,42,0.6)]"
          initial={false}
          animate={isOpen ? { x: 0, y: 0, rotate: -5 } : { x: 90, y: 70, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 110, damping: 17, delay: 0.75 }}
        >
          <p className="bg-[#1e293b] px-6 py-4 text-xl font-semibold text-[#fff]">Excel report</p>
          <div className="grid grid-cols-3 text-base font-semibold text-[#fff]">
            <span className="bg-[#0277c8] px-4 py-3">Received</span>
            <span className="bg-[#ffb300] px-4 py-3 text-[#3a2000]">Issued</span>
            <span className="bg-[#13694c] px-4 py-3">In stock</span>
          </div>
          <div className="flex h-44 items-end gap-3 px-6 pt-6">
            {SHEET_BARS.map((bar, index) => (
              <motion.span
                key={bar}
                className={`flex-1 rounded-t-md ${index % 2 ? 'fill-issued' : 'fill-received'}`}
                initial={false}
                animate={{ height: isOpen ? `${bar}%` : '18%' }}
                transition={{ duration: 0.7, delay: 1.1 + index * 0.07 }}
              />
            ))}
          </div>
          {[0, 1, 2, 3].map((row) => (
            <span key={row} className="mx-6 block h-9 border-t border-[#dfe6ef]" />
          ))}
        </motion.div>
        <motion.div
          className="absolute right-8 -bottom-6 w-80"
          initial={false}
          animate={isOpen ? { x: 0, y: 0, rotate: 6 } : { x: -120, y: 40, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 110, damping: 17, delay: 0.95 }}
        >
          <ThermalReceiptCard
            title="MRL/024/26-27"
            subtitle="Sample Steel Traders"
            meta="AWS, 28.12.2026"
            items={[
              {
                key: 'plate',
                name: 'MS Plate 10 mm',
                detail: `${formatQty(1113)} Kg × ₹66.78`,
                price: '74,326.14',
              },
            ]}
            totals={[
              { label: 'GST', value: '13,378.71' },
              { label: 'TOTAL ₹', value: '87,704.85', isStrong: true },
            ]}
            footer="Received by          Checked by"
          />
        </motion.div>
      </div>
    </Board>
  );
}
