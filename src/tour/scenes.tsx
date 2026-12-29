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
import { formatPaise, formatWholeRupees } from '../lib/format';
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
            meta="North Yard"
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

export const TOUR_SITES = [
  { id: 'north', name: 'North Yard', slips: 23, value: 28_40_218_00, x: -34, rotate: -13 },
  { id: 'pump', name: 'Pump House', slips: 24, value: 29_86_918_00, x: 0, rotate: 2 },
  { id: 'river', name: 'River Bridge', slips: 24, value: 29_78_490_00, x: 34, rotate: 13 },
];

export function AllSites({ chosen }: { chosen: string[] }) {
  const sites = TOUR_SITES.filter(({ id }) => chosen.includes(id));
  const value = useCountUp(sites.reduce((sum, site) => sum + site.value, 0));
  const gst = gstInPaise(Math.round(value), GST);
  return (
    <div className="tour-fit relative w-64 pt-20 sm:w-72 sm:pt-28">
      <AnimatePresence>
        {TOUR_SITES.filter(({ id }) => chosen.includes(id)).map((site) => (
          <motion.div
            key={site.id}
            aria-hidden="true"
            className="absolute inset-x-6 top-0 h-56 rounded-md bg-[#faf8f2] p-4 text-center text-[#2a2a2a] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.5)]"
            style={{ transformOrigin: '50% 130%' }}
            initial={{ y: 260, rotate: 0, opacity: 0 }}
            animate={{ y: 0, x: `${site.x}%`, rotate: site.rotate, opacity: 1 }}
            exit={{ y: 260, rotate: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 170, damping: 20 }}
          >
            <span className="block text-sm font-bold">{site.name}</span>
            <span className="block text-xs text-[#6b6b6b]">{site.slips} slips</span>
          </motion.div>
        ))}
      </AnimatePresence>
      <ThermalReceiptCard
        className="relative"
        title="Total bill"
        subtitle="RPP Infra Projects Limited"
        items={TOUR_SITES.map((site) => ({
          key: site.id,
          name: site.name,
          price: chosen.includes(site.id) ? formatWholeRupees(site.value) : '0',
        }))}
        totals={[
          { label: 'Material', value: formatWholeRupees(value) },
          { label: 'GST', value: formatWholeRupees(gst) },
          { label: 'TOTAL ₹', value: formatWholeRupees(value + gst), isStrong: true },
        ]}
      />
    </div>
  );
}

interface Finding {
  query: string;
  results: { title: string; note: string; icon: ReactNode }[];
}

export const FINDINGS: [Finding, ...Finding[]] = [
  {
    query: 'cement',
    results: [
      { title: 'Cement OPC 53', note: '4 MT in stock', icon: <StockIcon /> },
      { title: 'Example Cement Agency', note: '1 slip', icon: <SupplierIcon /> },
      { title: 'MRL/008/26-27', note: 'North Yard, 06.07.2026', icon: <SlipIcon /> },
    ],
  },
  {
    query: 'bridge',
    results: [
      { title: 'River Bridge', note: 'Erode', icon: <SiteIcon /> },
      { title: 'MRL/024/26-27', note: 'River Bridge, 25.12.2026', icon: <SlipIcon /> },
      { title: 'MRL/023/26-27', note: 'River Bridge, 14.12.2026', icon: <SlipIcon /> },
    ],
  },
  {
    query: 'bill 2047',
    results: [
      { title: 'MRL/024/26-27', note: 'Test Hardware Stores', icon: <SlipIcon /> },
      { title: 'Binding wire', note: '69 Kg on this bill', icon: <StockIcon /> },
    ],
  },
];

export function Finder({ finding }: { finding: Finding }) {
  const isStill = Boolean(useReducedMotion());
  const [typed, setTyped] = useState(isStill ? finding.query.length : 0);
  const isDone = typed >= finding.query.length;
  useEffect(() => {
    if (isDone) return;
    const timer = setTimeout(() => setTyped(typed + 1), typed === 0 ? 420 : 75);
    return () => clearTimeout(timer);
  }, [typed, isDone]);
  return (
    <div className="grid w-full max-w-md gap-3 text-neutral-900">
      <div className="flex h-14 items-center rounded-full bg-white px-6 text-lg shadow-[0_30px_60px_-24px_rgba(0,20,60,0.6)]">
        {finding.query.slice(0, typed)}
        <span className="tour-caret" />
      </div>
      <div className="min-h-56">
        <AnimatePresence>
          {isDone && (
            <motion.ul
              initial={isStill ? false : { opacity: 0, y: -14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={SPRING}
              className="grid gap-1 rounded-[26px] bg-white p-2.5 shadow-[0_40px_80px_-30px_rgba(0,20,60,0.65)]"
            >
              {finding.results.map(({ title, note, icon }, index) => (
                <li
                  key={title}
                  className={`flex items-center gap-3 rounded-[16px] px-4 py-3.5 ${index === 0 ? 'bg-neutral-100' : ''}`}
                >
                  {icon}
                  <span className="flex-1 truncate font-medium">{title}</span>
                  <span className="truncate text-sm text-neutral-500">{note}</span>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function Handover({ isSent }: { isSent: boolean }) {
  const isStill = Boolean(useReducedMotion());
  const rows = [
    { name: 'Pump House', isHere: true },
    { name: 'River Bridge', isHere: true },
    { name: 'North Yard', isHere: isSent },
  ];
  return (
    <div className="relative grid w-full max-w-xl grid-cols-[0.55fr_1fr] items-end gap-[14%]">
      <div className="grid aspect-[0.52] content-start gap-3 rounded-[1.8rem] border-[5px] border-[#0b0f17] bg-white p-3 pt-6 text-neutral-900 shadow-[0_40px_80px_-30px_#000]">
        <span className="text-xs text-neutral-500">Site</span>
        <span className="text-base leading-tight font-semibold sm:text-lg">North Yard</span>
        <span className="mesh mesh-received block rounded-2xl p-3 text-sm font-medium">
          23 slips
        </span>
      </div>
      <div>
        <div className="grid aspect-[1.5] content-start gap-2 rounded-t-2xl border-[6px] border-b-0 border-[#0b0f17] bg-white p-3 text-neutral-900 sm:p-5">
          <span className="text-xs text-neutral-500">Office</span>
          {rows.map(({ name, isHere }) => (
            <span
              key={name}
              className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors delay-700 duration-500 sm:text-sm ${isHere ? 'bg-emerald-50 text-emerald-800' : 'bg-neutral-100 text-neutral-400'}`}
            >
              {name}
              <span className="tabular-nums">{isHere ? '✓' : 'waiting'}</span>
            </span>
          ))}
        </div>
        <div className="-mx-[6%] h-3 rounded-b-xl bg-[#2b3444]" />
      </div>
      <motion.div
        aria-hidden="true"
        className="absolute bottom-[34%] left-[8%] grid h-16 w-14 content-end rounded-xl bg-[#ffc21f] p-1.5 sm:h-24 sm:w-20 sm:p-2.5 text-[#3a2000] shadow-[0_24px_40px_-14px_#000]"
        initial={false}
        animate={
          isSent
            ? isStill
              ? { opacity: 0 }
              : {
                  left: ['8%', '34%', '66%'],
                  y: [0, -150, 0],
                  rotate: [0, 14, 0],
                  scale: [1, 1.12, 0.35],
                  opacity: [1, 1, 0],
                }
            : { left: '8%', y: 0, rotate: -6, scale: 1, opacity: 1 }
        }
        transition={{ duration: isSent && !isStill ? 1.05 : 0.4, ease: 'easeInOut' }}
      >
        <span className="text-[0.62rem] leading-tight font-semibold sm:text-xs">
          North Yard backup
        </span>
      </motion.div>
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
