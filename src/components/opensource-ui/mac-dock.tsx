import { forwardRef, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';

import { Link } from 'react-router';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';

import { cn } from './cn';

export type MacDockItem = Readonly<{
  title: string;
  icon: ReactNode;
  href: string;
  isActive?: boolean;
}>;

export type MacDockProps = Readonly<
  {
    items?: readonly MacDockItem[];
    desktopClassName?: string;
  } & Omit<ComponentPropsWithoutRef<'div'>, 'children'>
>;

const SPRING_CONFIG = {
  mass: 0.1,
  stiffness: 170,
  damping: 13,
};

function DockIcon({
  pointerY,
  item,
  reducedMotion,
}: Readonly<{
  pointerY: MotionValue<number>;
  item: MacDockItem;
  reducedMotion: boolean;
}>) {
  const ref = useRef<HTMLSpanElement>(null);

  const distance = useTransform(pointerY, (val) => {
    if (reducedMotion || !Number.isFinite(val)) return 120;
    const bounds = ref.current?.getBoundingClientRect();
    if (!bounds) return 120;
    return val - bounds.top - bounds.height / 2;
  });

  const sizeTransform = useTransform(distance, [-120, 0, 120], [44, 66, 44]);
  const liftTransform = useTransform(distance, [-120, 0, 120], [0, 4, 0]);

  const size = useSpring(sizeTransform, SPRING_CONFIG);
  const x = useSpring(liftTransform, SPRING_CONFIG);

  const [hovered, setHovered] = useState(false);

  return (
    <Link
      to={item.href}
      aria-label={item.title}
      aria-current={item.isActive ? 'page' : undefined}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className="group relative inline-flex w-11 shrink-0 cursor-pointer items-center justify-start rounded-[13px] outline-none"
    >
      <motion.span
        ref={ref}
        style={reducedMotion ? { width: 44, height: 44 } : { width: size, height: size, x }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative flex aspect-square shrink-0 items-center justify-center transition-transform duration-150 group-active:scale-95"
      >
        {item.isActive && (
          <span
            aria-hidden="true"
            className="absolute top-1/2 -left-[7px] size-[5px] -translate-y-1/2 rounded-full bg-neutral-800"
          />
        )}
        <AnimatePresence>
          {hovered && (
            <motion.span
              initial={
                reducedMotion ? { opacity: 1, x: 0, y: '-50%' } : { opacity: 0, x: -6, y: '-50%' }
              }
              animate={{ opacity: 1, x: 0, y: '-50%' }}
              exit={reducedMotion ? undefined : { opacity: 0, x: -3, y: '-50%' }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute top-1/2 left-[calc(100%+0.75rem)] z-30 block w-fit rounded-[7px] bg-neutral-950 px-3 py-1.5 text-body leading-tight font-medium tracking-[-0.01em] whitespace-nowrap text-white shadow-[0_6px_16px_-4px_rgba(0,0,0,0.35)]"
            >
              {item.title}
            </motion.span>
          )}
        </AnimatePresence>

        <span className="block size-full filter-[drop-shadow(0_3px_5px_rgba(0,0,0,0.12))] transition-[filter] duration-200 group-hover:filter-[drop-shadow(0_8px_12px_rgba(0,0,0,0.18))]">
          {item.icon}
        </span>
      </motion.span>
    </Link>
  );
}

export const MacDock = forwardRef<HTMLDivElement, MacDockProps>(
  ({ className, items = [], desktopClassName, ...props }, ref) => {
    const pointerY = useMotionValue(Infinity);
    const reducedMotion = Boolean(useReducedMotion());

    return (
      <div
        ref={ref}
        data-slot="mac-dock"
        className={cn('relative overflow-visible', className)}
        {...props}
      >
        <motion.nav
          aria-label="App navigation"
          onMouseMove={(e) => pointerY.set(e.clientY)}
          onPointerMove={(e) => pointerY.set(e.clientY)}
          onMouseLeave={() => pointerY.set(Infinity)}
          onPointerLeave={() => pointerY.set(Infinity)}
          className={cn(
            'relative flex w-[66px] flex-col items-start gap-2 rounded-[24px] bg-track py-3 pl-[11px] backdrop-blur-2xl',
            'shadow-[0_0_0_1px_rgba(24,24,27,0.06),0_18px_38px_-14px_rgba(24,24,27,0.16),0_4px_12px_-2px_rgba(24,24,27,0.06),inset_0_1px_0_var(--sheen),inset_0_-1px_2px_rgba(24,24,27,0.04)]',
            desktopClassName,
          )}
        >
          {items.map((item) => (
            <DockIcon
              key={item.title}
              pointerY={pointerY}
              item={item}
              reducedMotion={reducedMotion}
            />
          ))}
        </motion.nav>
      </div>
    );
  },
);

MacDock.displayName = 'MacDock';
