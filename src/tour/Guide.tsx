import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { TourRole } from './progress';
import { useIsWide } from '../useIsWide';
import { getStops, type Stop } from './stops';

const PADDING = 8;
const GAP = 18;
const MARGIN = 16;
const CARD_WIDTH = 360;
const FALLBACK_AFTER_MS = 700;
const GIVE_UP_AFTER_MS = 1300;
const SPRING = { type: 'spring', stiffness: 230, damping: 28, mass: 0.9 } as const;

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Found {
  index: number;
  element: Element;
  text: string;
}

const find = (target: string) =>
  [...document.querySelectorAll(`[data-tour="${target}"]`)].find((element) => {
    const { width, height } = element.getBoundingClientRect();
    return width > 0 && height > 0;
  });

function measure(element: Element): Box {
  const { left, top, width, height } = element.getBoundingClientRect();
  return {
    left: left - PADDING,
    top: top - PADDING,
    width: width + PADDING * 2,
    height: height + PADDING * 2,
  };
}

const isSame = (a: Box | undefined, b: Box) =>
  a !== undefined &&
  Math.abs(a.left - b.left) + Math.abs(a.top - b.top) < 1 &&
  Math.abs(a.width - b.width) + Math.abs(a.height - b.height) < 1;

function placeCard(box: Box, cardWidth: number, cardHeight: number) {
  const { innerWidth, innerHeight } = window;
  const fit = (value: number, size: number, room: number) =>
    Math.max(MARGIN, Math.min(value, room - size - MARGIN));
  const right = box.left + box.width + GAP;
  if (box.width < innerWidth / 3 && right + cardWidth + MARGIN < innerWidth) {
    return {
      left: right,
      top: fit(box.top + box.height / 2 - cardHeight / 2, cardHeight, innerHeight),
    };
  }
  const beside = box.left - GAP - cardWidth;
  if (box.height > innerHeight / 3 && beside > MARGIN) {
    return {
      left: beside,
      top: fit(box.top + box.height / 2 - cardHeight / 2, cardHeight, innerHeight),
    };
  }
  const left = fit(box.left + box.width / 2 - cardWidth / 2, cardWidth, innerWidth);
  const below = box.top + box.height + GAP;
  if (below + cardHeight + MARGIN < innerHeight) return { left, top: below };
  return { left, top: fit(box.top - GAP - cardHeight, cardHeight, innerHeight) };
}

interface GuideProps {
  role: TourRole;
  hasSlips: boolean;
  lastAction: string;
  onFinish: (isDone: boolean) => void;
}

export function Guide({ role, hasSlips, lastAction, onFinish }: GuideProps) {
  const isStill = Boolean(useReducedMotion());
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const cardRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const direction = useRef(1);
  const isWide = useIsWide();
  const [stops] = useState(() => getStops(role, hasSlips, isWide));
  const [index, setIndex] = useState(0);
  const [found, setFound] = useState<Found>();
  const [box, setBox] = useState<Box>();
  const [card, setCard] = useState({ width: CARD_WIDTH, height: 220 });
  const stop: Stop = stops[index] ?? stops[0]!;
  const isLast = index >= stops.length - 1;

  const go = useCallback(
    (step: 1 | -1) => {
      direction.current = step;
      const next = index + step;
      if (next >= stops.length) onFinish(true);
      else setIndex(Math.max(0, next));
    },
    [index, onFinish, stops.length],
  );

  useEffect(() => {
    if (stop.path && stop.path !== pathname) void navigate(stop.path);
  }, [navigate, pathname, stop.path]);

  useEffect(() => {
    const startedAt = performance.now();
    const look = () => {
      const passed = performance.now() - startedAt;
      const { fallback } = stop;
      const main = find(stop.target);
      const second = passed > FALLBACK_AFTER_MS && fallback ? find(fallback.target) : undefined;
      const element = main ?? second;
      if (element) {
        clearInterval(timer);
        element.scrollIntoView({ block: 'center' });
        setFound({ index, element, text: main ? stop.text : (fallback?.text ?? stop.text) });
      } else if (passed > GIVE_UP_AFTER_MS) {
        clearInterval(timer);
        go(index === 0 || direction.current > 0 ? 1 : -1);
      }
    };
    const timer = setInterval(look, 60);
    return () => clearInterval(timer);
  }, [go, index, stop]);

  useEffect(() => {
    if (!found) return;
    let frame = 0;
    const follow = () => {
      const next = measure(found.element);
      if (next.width > PADDING * 2) setBox((last) => (isSame(last, next) ? last : next));
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [found]);

  useLayoutEffect(() => {
    const element = cardRef.current;
    if (element) setCard({ width: element.offsetWidth, height: element.offsetHeight });
    nextRef.current?.focus({ preventScroll: true });
  }, [found]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onFinish(false);
      if (event.key === 'ArrowRight') go(1);
      if (event.key === 'ArrowLeft' && index > 0) go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index, onFinish]);

  const shown = found ? (stops[found.index] ?? stop) : stop;
  const spot = box ?? {
    left: window.innerWidth / 2,
    top: window.innerHeight / 2,
    width: 0,
    height: 0,
  };
  const transition = isStill ? { duration: 0 } : SPRING;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="App tour"
      className="fixed inset-0 z-[90]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: isStill ? 0 : 0.35 }}
    >
      <motion.div
        aria-hidden="true"
        className="tour-light absolute"
        initial={false}
        animate={{ ...spot }}
        transition={transition}
      />
      {found && box && (
        <motion.div
          ref={cardRef}
          className="absolute grid w-[min(22.5rem,calc(100vw-2rem))] gap-4 rounded-[1.6rem] bg-white p-6 text-neutral-900 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.7)]"
          initial={{ opacity: 0, ...placeCard(box, card.width, card.height) }}
          animate={{ opacity: 1, ...placeCard(box, card.width, card.height) }}
          transition={transition}
        >
          <div aria-live="polite" className="grid gap-2">
            <h2 className="text-xl! leading-tight">{shown.title}</h2>
            <p className="text-base leading-snug text-neutral-600">{found.text}</p>
          </div>
          <span aria-hidden="true" className="flex gap-1">
            {stops.map(({ title }, dot) => (
              <span
                key={title}
                className={`h-1 flex-1 rounded-full transition-colors duration-300 ${dot <= index ? 'bg-neutral-900' : 'bg-neutral-200'}`}
              />
            ))}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="mr-auto cursor-pointer text-sm font-medium text-neutral-500 hover:text-neutral-900"
              onClick={() => onFinish(false)}
            >
              End tour
            </button>
            {index > 0 && (
              <button type="button" className="btn h-11 rounded-full" onClick={() => go(-1)}>
                Back
              </button>
            )}
            <button
              ref={nextRef}
              type="button"
              className="btn btn-main rounded-full"
              onClick={() => go(1)}
            >
              {isLast ? lastAction : 'Next'}
            </button>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
