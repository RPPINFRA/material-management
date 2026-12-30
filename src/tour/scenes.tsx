import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from 'motion/react';
import { useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react';
import { SiteIcon, SlipIcon, StockIcon, SupplierIcon } from '../components/icons';
import { ThermalReceiptCard } from '../components/opensource-ui/thermal-receipt-card';
import { formatPaise } from '../lib/format';
import { gstInPaise, valueInPaise } from '../lib/money';

export const BILLED = 100;
const RATE = 1450;
const GST = 18;
const SPRING = { type: 'spring', stiffness: 260, damping: 26 } as const;

interface SliderProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
}

export function Slider({ label, value, min = 0, max, onChange }: SliderProps) {
  const id = useId();
  const percent = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <div className="grid gap-3">
      <label htmlFor={id} className="flex items-baseline justify-between text-base font-medium">
        {label}
        <output htmlFor={id} className="text-3xl font-semibold tracking-tight tabular-nums">
          {value}
        </output>
      </label>
      <input
        id={id}
        type="range"
        className="tour-range"
        style={{ '--filled': `${percent}%` } as CSSProperties}
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

export function useCountUp(target: number): number {
  const isStill = Boolean(useReducedMotion());
  const count = useMotionValue(target);
  const [shown, setShown] = useState(target);
  useMotionValueEvent(count, 'change', setShown);
  useEffect(() => {
    const controls = animate(count, target, {
      duration: isStill ? 0 : 0.6,
      ease: [0.22, 1, 0.36, 1],
    });
    return () => controls.stop();
  }, [count, target, isStill]);
  return shown;
}

const POSTERS = [
  { id: 'received', name: 'Received', look: 'mesh-received', x: '-64%', rotate: -7, order: 0 },
  { id: 'issued', name: 'Issued', look: 'mesh-issued', x: '0%', rotate: 0, order: 1 },
  { id: 'stock', name: 'In stock', look: 'mesh-stock', x: '64%', rotate: 7, order: 2 },
];

export function Posters() {
  const isStill = Boolean(useReducedMotion());
  return (
    <div className="relative h-64 w-full max-w-xl sm:h-80 lg:h-[30rem]">
      {POSTERS.map(({ id, name, look, x, rotate, order }) => (
        <motion.div
          key={id}
          className="absolute inset-y-0 left-1/2 w-[42%]"
          initial={isStill ? false : { x: '-50%', y: 90, rotate: 0, opacity: 0 }}
          animate={{ x: `calc(-50% + ${x})`, y: Math.abs(rotate) * 2.4, rotate, opacity: 1 }}
          transition={{ ...SPRING, stiffness: 120, damping: 18, delay: 0.25 + order * 0.13 }}
        >
          <motion.div
            layoutId={`tour-${id}`}
            style={{ borderRadius: 30 }}
            className={`mesh ${look} size-full shadow-[0_40px_80px_-30px_rgba(15,23,42,0.55)]`}
          />
          <span
            className={`absolute top-5 left-5 text-lg font-semibold tracking-tight lg:text-2xl ${id === 'issued' ? 'text-[#3a2000]' : 'text-[#fff]'}`}
          >
            {name}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

export function Delivery({ received }: { received: number }) {
  const isStill = Boolean(useReducedMotion());
  const missing = BILLED - received;
  const value = valueInPaise(received, RATE);
  const gst = gstInPaise(value, GST);
  return (
    <div className="tour-fit relative w-72 sm:w-80">
      <div className="relative z-10 h-7 rounded-full bg-[#101214] shadow-[0_24px_40px_-14px_rgba(0,0,0,0.6)]">
        <span className="absolute inset-x-5 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#000]" />
      </div>
      <div className="-mt-3.5 overflow-hidden px-3 pb-10">
        <motion.div
          className="relative"
          initial={isStill ? false : { y: '-102%' }}
          animate={{ y: 0 }}
          transition={{ duration: 1.5, delay: 0.35, ease: [0.3, 0.1, 0.2, 1] }}
        >
          <ThermalReceiptCard
            className="max-w-none"
            title="MRL/001/26-27"
            subtitle="Sample Pipe Traders"
            meta="BHEL (Varanasi)"
            items={[
              {
                key: 'pipe',
                name: 'MS Pipe 50 x 3 mm',
                detail: `${received} nos × ₹1,450.00`,
                price: formatPaise(value),
              },
            ]}
            totals={[
              { label: 'Billed', value: `${BILLED} nos` },
              { label: 'Received', value: `${received} nos` },
              { label: 'GST', value: formatPaise(gst) },
              { label: 'TOTAL ₹', value: formatPaise(value + gst), isStrong: true },
            ]}
            footer={missing > 0 ? '\u00a0' : 'Bill 2047, PO 523'}
          />
          <AnimatePresence>
            {missing > 0 && (
              <motion.span
                key="stamp"
                aria-hidden="true"
                initial={isStill ? false : { scale: 2.4, rotate: -30, opacity: 0 }}
                animate={{ scale: 1, rotate: -6, opacity: 1 }}
                exit={{ scale: 1.3, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-lg border-[3px] border-[#e50914] bg-[#faf8f2]/85 px-3 py-1 text-xl font-bold tracking-wide text-[#e50914] uppercase tabular-nums"
              >
                {missing} short
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}

const PIPES = 20;

function Pipe({ id }: { id: number }) {
  return (
    <motion.span
      layoutId={`tour-pipe-${id}`}
      transition={{ type: 'spring', stiffness: 210, damping: 21, delay: (id % 5) * 0.018 }}
      className="tour-pipe"
    />
  );
}

export function Yard({ received, issued }: { received: number; issued: number }) {
  const left = received - issued;
  const pipesLeft = left === 0 ? 0 : Math.max(1, Math.round((left / received) * PIPES));
  const pipes = Array.from({ length: PIPES }, (_, index) => index);
  const areas = [
    {
      name: 'in the yard',
      count: left,
      pipes: pipes.slice(0, pipesLeft),
      look: 'mesh mesh-stock shadow-[0_40px_80px_-30px_rgba(20,60,40,0.7)]',
    },
    {
      name: 'at work',
      count: issued,
      pipes: pipes.slice(pipesLeft),
      look: 'border-2 border-dashed border-[#3a2000]/35 text-[#3a2000]',
    },
  ];
  return (
    <div className="tour-yard grid w-full max-w-xl grid-cols-2 gap-3 sm:gap-4">
      {areas.map((area) => (
        <div
          key={area.name}
          className={`grid min-h-60 content-between gap-6 rounded-[1.75rem] p-4 sm:min-h-80 sm:p-6 lg:min-h-[26rem] ${area.look}`}
        >
          <p>
            <span className="block text-5xl leading-none font-semibold tracking-[-0.04em] tabular-nums lg:text-7xl">
              {area.count}
            </span>
            <span className="mt-2 block text-base font-medium">{area.name}</span>
          </p>
          <div className="flex flex-wrap-reverse content-start gap-1.5 sm:gap-2">
            {area.pipes.map((id) => (
              <Pipe key={id} id={id} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

interface Finding {
  query: string;
  results: { title: string; note: string; icon: ReactNode }[];
}

const FINDINGS: [Finding, ...Finding[]] = [
  {
    query: 'cement',
    results: [
      { title: 'Cement OPC 53', note: '4 MT in stock', icon: <StockIcon /> },
      { title: 'Example Cement Agency', note: '3 slips', icon: <SupplierIcon /> },
      { title: 'MRL/008/26-27', note: 'NWS, 06.07.2026', icon: <SlipIcon /> },
    ],
  },
  {
    query: 'bhel',
    results: [
      { title: 'BHEL (Varanasi)', note: '18 slips', icon: <SiteIcon /> },
      { title: 'BHEL (Kodarma)', note: '18 slips', icon: <SiteIcon /> },
      { title: 'MRL/018/26-27', note: 'BHEL (Varanasi)', icon: <SlipIcon /> },
    ],
  },
  {
    query: 'invoice 4147',
    results: [
      { title: 'MRL/012/26-27', note: 'Demo Pipes and Fittings', icon: <SlipIcon /> },
      { title: 'GI Pipe 25 mm', note: '76 mts on this invoice', icon: <StockIcon /> },
    ],
  },
];
const TYPE_MS = 80;
const ERASE_MS = 32;
const HOLD_MS = 2300;

export function Finder() {
  const isStill = Boolean(useReducedMotion());
  const [state, setState] = useState({ index: 0, typed: 0, isErasing: false });
  const finding = FINDINGS[state.index % FINDINGS.length] ?? FINDINGS[0];
  const typed = isStill ? finding.query.length : state.typed;
  const isDone = typed >= finding.query.length && !state.isErasing;

  useEffect(() => {
    const { index, isErasing } = state;
    const next = () => {
      if (isStill || (isErasing && typed === 0)) {
        return setState({ index: index + 1, typed: 0, isErasing: false });
      }
      if (isErasing) return setState({ index, typed: typed - 1, isErasing });
      return setState(
        isDone ? { index, typed, isErasing: true } : { index, typed: typed + 1, isErasing },
      );
    };
    const wait = isDone ? HOLD_MS : isErasing ? ERASE_MS : typed === 0 ? 420 : TYPE_MS;
    const timer = setTimeout(next, wait);
    return () => clearTimeout(timer);
  }, [isDone, isStill, state, typed]);

  return (
    <div className="grid w-full max-w-md gap-3 text-neutral-900">
      <div className="flex h-16 items-center rounded-full bg-white px-7 text-xl shadow-[0_30px_60px_-24px_rgba(0,20,60,0.6)]">
        {finding.query.slice(0, typed)}
        <span className="tour-caret" />
      </div>
      <div className="min-h-60">
        <AnimatePresence mode="wait">
          {isDone && (
            <motion.ul
              key={finding.query}
              initial={isStill ? false : { opacity: 0, y: -14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
              transition={SPRING}
              className="grid gap-1 rounded-[26px] bg-white p-2.5 shadow-[0_40px_80px_-30px_rgba(0,20,60,0.65)]"
            >
              {finding.results.map(({ title, note, icon }, index) => (
                <li
                  key={title}
                  className={`flex items-center gap-3 rounded-[16px] px-4 py-4 ${index === 0 ? 'bg-neutral-100' : ''}`}
                >
                  {icon}
                  <span className="flex-1 truncate font-semibold">{title}</span>
                  <span className="truncate text-sm text-neutral-600">{note}</span>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const PAPER_FACTS = [
  ['Supplier', 'Demo Pipes and Fittings'],
  ['Site', 'BHEL (Varanasi)'],
  ['Bill', '2047, 28.12.2026'],
  ['Invoice', 'INV-4147, 28.12.2026'],
];
const SIGNATURE = 'M4 30c10-26 18-26 16-6s8 6 16-8 12-8 10 4 10 2 18-8 14 6 26 0 14-8 24-4';

export function PaperSlip({ isPrinting }: { isPrinting: boolean }) {
  const isStill = Boolean(useReducedMotion());
  const isOut = isPrinting || isStill;
  return (
    <div className="tour-fit w-[22rem] sm:w-[26rem]">
      <div className="relative z-10 h-9 rounded-full bg-[#05070c] shadow-[0_24px_40px_-14px_#000]">
        <span className="absolute inset-x-6 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#2b3444]" />
      </div>
      <div className="-mt-4 h-[31rem] overflow-hidden px-5">
        <motion.div
          className="h-[29.5rem] bg-[#fff] p-7 pt-9 text-[#1e293b] shadow-[0_40px_70px_-30px_#000]"
          initial={isStill ? false : { y: '-86%' }}
          animate={{ y: isOut ? 0 : '-86%' }}
          transition={{ duration: 1.7, ease: [0.3, 0.05, 0.25, 1] }}
        >
          <p className="flex items-end justify-between border-b-2 border-[#1e293b] pb-3">
            <span>
              <span className="block text-base font-bold">RPP Infra Projects Limited</span>
              <span className="text-xs text-[#556274]">Material received list</span>
            </span>
            <span className="text-sm font-bold">MRL/012/26-27</span>
          </p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 py-4">
            {PAPER_FACTS.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-[#556274]">{label}</dt>
                <dd className="text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="flex justify-between bg-[#1e293b] px-3 py-2 text-xs font-semibold text-[#fff]">
            <span>Material</span>
            <span>Total ₹</span>
          </p>
          <p className="flex justify-between border-b border-[#dfe6ef] px-3 py-2.5 text-sm">
            <span>GI Pipe 25 mm, 76 mts</span>
            <span className="tabular-nums">81,835.51</span>
          </p>
          <p className="flex justify-between px-3 py-3 text-base font-bold">
            <span>Total</span>
            <span className="tabular-nums">81,835.51</span>
          </p>
          <div className="mt-9 grid grid-cols-2 gap-8 text-xs text-[#556274]">
            {['Received by', 'Checked by'].map((label, index) => (
              <span key={label} className="relative border-t border-[#1e293b] pt-1.5">
                <svg
                  viewBox="0 0 120 40"
                  className="absolute -top-10 left-1 w-28"
                  aria-hidden="true"
                >
                  <motion.path
                    d={SIGNATURE}
                    fill="none"
                    stroke="#0050c8"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    initial={isStill ? false : { pathLength: 0, opacity: 0 }}
                    animate={isOut ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
                    transition={{ duration: 0.9, delay: 1.7 + index * 0.6 }}
                  />
                </svg>
                {label}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export function Repair({ isFixed }: { isFixed: boolean }) {
  const isStill = Boolean(useReducedMotion());
  return (
    <div className="tour-fit relative w-72 pb-24 sm:w-80">
      <ThermalReceiptCard
        className="max-w-none"
        title="MRL/002/26-27"
        subtitle="Example Cement Agency"
        items={[
          {
            key: 'cement',
            name: 'Cement OPC 53',
            detail: `${isFixed ? 15 : 51} MT × ₹7,700.00`,
            price: formatPaise(valueInPaise(isFixed ? 15 : 51, 7700)),
          },
        ]}
        totals={[
          {
            label: 'GST',
            value: formatPaise(gstInPaise(valueInPaise(isFixed ? 15 : 51, 7700), GST)),
          },
          {
            label: 'TOTAL ₹',
            value: formatPaise(
              valueInPaise(isFixed ? 15 : 51, 7700) +
                gstInPaise(valueInPaise(isFixed ? 15 : 51, 7700), GST),
            ),
            isStrong: true,
          },
        ]}
        footer="Bill 311, PO 88"
      />
      <AnimatePresence>
        {isFixed && (
          <motion.div
            initial={isStill ? false : { opacity: 0, y: -50, rotate: 0 }}
            animate={{ opacity: 1, y: 0, rotate: -3 }}
            exit={{ opacity: 0, y: -40 }}
            transition={SPRING}
            className="absolute inset-x-[-6%] bottom-0 rounded-2xl bg-[#ffc21f] p-4 text-sm text-[#3a2000] shadow-[0_30px_50px_-20px_rgba(0,0,0,0.6)]"
          >
            <span className="block font-semibold">Corrected by you, just now</span>
            <span className="mt-1 block">
              Received quantity: <s className="opacity-60">51</s> <b>15</b>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
