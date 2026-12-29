import { motion, useReducedMotion } from 'motion/react';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { cn } from './cn';

const BLUR = 6;
const GOO = '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -12';
const PAD = 48;
const GAP = 12;
const INSET = 5;
const PANEL_RADIUS = 20;
const SCREEN_MARGIN = 14;
const TRIGGER_RADIUS = 14;
const OPEN = { type: 'spring', stiffness: 300, damping: 21, mass: 0.88 } as const;
const CLOSE = { type: 'spring', stiffness: 430, damping: 33, mass: 0.78 } as const;

function useSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setSize({ width: element.offsetWidth, height: element.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

interface DropletPopoverProps {
  label: string;
  trigger: ReactNode;
  width: number;
  role?: 'menu' | 'dialog';
  className?: string;
  children: ReactNode;
}

export function DropletPopover({
  label,
  trigger,
  width,
  role = 'dialog',
  className,
  children,
}: DropletPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const isStill = Boolean(useReducedMotion());
  const id = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const button = useSize(triggerRef);
  const content = useSize(contentRef);
  const [left, setLeft] = useState(0);
  const top = button.height + GAP;
  const minLeft = Math.min(0, left);

  const place = useCallback(() => {
    const start = triggerRef.current?.getBoundingClientRect().left ?? 0;
    const room = document.documentElement.clientWidth - SCREEN_MARGIN - start - width;
    setLeft(Math.max(SCREEN_MARGIN - start, Math.min(0, room)));
  }, [width]);

  useLayoutEffect(() => {
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [place, button.width]);

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    const { signal } = controller;
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (!boxRef.current?.contains(event.target as Node)) setIsOpen(false);
      },
      { signal },
    );
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape') return;
        setIsOpen(false);
        triggerRef.current?.focus();
      },
      { signal },
    );
    return () => controller.abort();
  }, [isOpen]);

  return (
    <div ref={boxRef} className={cn('relative inline-block', isOpen ? 'z-40' : 'z-20', className)}>
      <svg aria-hidden="true" className="pointer-events-none absolute size-0 overflow-hidden">
        <filter id={`${id}goo`} colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation={BLUR} result="blur" />
          <feColorMatrix in="blur" mode="matrix" values={GOO} />
        </filter>
      </svg>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute [filter:drop-shadow(0_16px_36px_rgba(15,23,42,0.12))_drop-shadow(0_2px_5px_rgba(15,23,42,0.06))]"
        style={{
          top: -PAD,
          left: minLeft - PAD,
          width: Math.max(button.width, left + width) - minLeft + PAD * 2,
          height: top + content.height + PAD * 2,
        }}
      >
        <div
          className="relative size-full"
          style={isStill ? undefined : { filter: `url(#${CSS.escape(`${id}goo`)})` }}
        >
          <div
            className="absolute bg-white"
            style={{
              top: PAD,
              left: PAD - minLeft,
              width: button.width,
              height: button.height,
              borderRadius: TRIGGER_RADIUS,
            }}
          />
          <motion.div
            className="absolute top-0 left-0 bg-white"
            initial={false}
            animate={
              isOpen
                ? {
                    x: PAD - minLeft + left,
                    y: PAD + top,
                    width,
                    height: content.height,
                    borderRadius: PANEL_RADIUS,
                  }
                : {
                    x: PAD - minLeft + INSET,
                    y: PAD + INSET,
                    width: Math.max(0, button.width - INSET * 2),
                    height: Math.max(0, button.height - INSET * 2),
                    borderRadius: TRIGGER_RADIUS,
                  }
            }
            transition={isStill ? { duration: 0 } : isOpen ? OPEN : CLOSE}
          />
        </div>
      </div>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-expanded={isOpen}
        aria-haspopup={role}
        aria-controls={id}
        onClick={() => {
          place();
          setIsOpen(!isOpen);
        }}
        className="group relative z-10 inline-flex h-11 max-w-full cursor-pointer items-center gap-2.5 rounded-[14px] px-4 text-sm font-medium text-neutral-800 hover:text-neutral-950"
      >
        {trigger}
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={cn(
            'size-3.5 shrink-0 text-neutral-500 transition-transform duration-250',
            isOpen && 'rotate-180',
          )}
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      <motion.div
        ref={contentRef}
        id={id}
        role={role}
        aria-label={label}
        aria-hidden={!isOpen}
        inert={!isOpen}
        initial={false}
        animate={
          isOpen
            ? { opacity: 1, y: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 20px)' }
            : {
                opacity: 0,
                y: isStill ? 0 : -6,
                scale: isStill ? 1 : 0.975,
                clipPath: isStill
                  ? 'inset(0% 0% 0% 0% round 20px)'
                  : 'inset(0% 45% 80% 0% round 20px)',
              }
        }
        transition={
          isOpen
            ? { duration: isStill ? 0 : 0.3, delay: isStill ? 0 : 0.05, ease: [0.22, 1, 0.36, 1] }
            : { duration: isStill ? 0 : 0.1 }
        }
        className="absolute z-10 overflow-hidden"
        style={{
          top,
          left,
          width,
          borderRadius: PANEL_RADIUS,
          transformOrigin: `${button.width / 2 - left}px 0`,
          pointerEvents: isOpen ? 'auto' : 'none',
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
