import { Fragment, useId, useRef, useState, type ReactNode } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { Link } from 'react-router';

export interface MacDockItem {
  id: string;
  title: string;
  icon: ReactNode;
  href: string;
  dividerBefore?: boolean;
}

const SIZE = 44;
const LARGE = 60;
const REACH = 110;
const SIZE_SPRING = { mass: 0.1, stiffness: 170, damping: 13 };
const PILL_SPRING = { type: 'spring', stiffness: 380, damping: 32, mass: 0.8 } as const;

interface DockIconProps {
  item: MacDockItem;
  isActive: boolean;
  isStill: boolean;
  pillId: string;
  pointerY: MotionValue<number>;
}

function DockIcon({ item, isActive, isStill, pillId, pointerY }: DockIconProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [isPointed, setIsPointed] = useState(false);
  const distance = useTransform(pointerY, (y) => {
    const box = ref.current?.getBoundingClientRect();
    return isStill || !box || !Number.isFinite(y) ? REACH : y - box.top - box.height / 2;
  });
  const size = useSpring(
    useTransform(distance, [-REACH, 0, REACH], [SIZE, LARGE, SIZE]),
    SIZE_SPRING,
  );

  return (
    <Link
      to={item.href}
      data-tour={`dock:${item.id}`}
      aria-label={item.title}
      aria-current={isActive ? 'page' : undefined}
      onMouseEnter={() => setIsPointed(true)}
      onMouseLeave={() => setIsPointed(false)}
      onFocus={(event) => setIsPointed(event.target.matches(':focus-visible'))}
      onBlur={() => setIsPointed(false)}
      className="group relative flex w-11 rounded-[13px] outline-none"
    >
      <motion.span
        ref={ref}
        style={{ width: size, height: size }}
        className={`relative grid shrink-0 place-items-center rounded-[30%] transition-[background-color,color,box-shadow] duration-200 group-focus-visible:ring-2 group-focus-visible:ring-neutral-900/30 [&>svg]:relative [&>svg]:size-[42%] ${
          isPointed && !isActive ? 'bg-white shadow-[0_10px_24px_-10px_rgba(24,24,27,0.35)]' : ''
        } ${isActive || isPointed ? 'text-neutral-950' : 'text-neutral-500'}`}
      >
        {isActive && (
          <motion.span
            layoutId={pillId}
            aria-hidden="true"
            transition={isStill ? { duration: 0 } : PILL_SPRING}
            className="absolute inset-0 rounded-[30%] bg-white shadow-[0_2px_8px_-2px_rgba(24,24,27,0.16),0_1px_2px_rgba(24,24,27,0.06),inset_0_1px_0_var(--sheen)]"
          />
        )}
        {item.icon}
        <AnimatePresence>
          {isPointed && (
            <motion.span
              initial={isStill ? false : { opacity: 0, x: -6, y: '-50%' }}
              animate={{ opacity: 1, x: 0, y: '-50%' }}
              exit={{ opacity: 0, x: isStill ? 0 : -3, y: '-50%' }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute top-1/2 left-[calc(100%+0.6rem)] z-30 rounded-[9px] bg-neutral-950 px-3 py-1.5 text-body leading-tight font-medium whitespace-nowrap text-white shadow-[0_6px_16px_-4px_rgba(0,0,0,0.35)]"
            >
              {item.title}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.span>
    </Link>
  );
}

export function MacDock({ items, activeId }: { items: readonly MacDockItem[]; activeId: string }) {
  const pointerY = useMotionValue(Infinity);
  const isStill = Boolean(useReducedMotion());
  const pillId = useId();
  return (
    <nav
      aria-label="App navigation"
      onPointerMove={(event) => pointerY.set(event.clientY)}
      onPointerLeave={() => pointerY.set(Infinity)}
      className="flex w-[60px] flex-col gap-1 rounded-[22px] bg-track p-2 shadow-[0_18px_40px_-14px_rgba(24,24,27,0.14),0_4px_12px_-3px_rgba(24,24,27,0.06),inset_0_1px_0_var(--sheen),inset_0_-1px_2px_rgba(24,24,27,0.04)] backdrop-blur-2xl"
    >
      {items.map((item) => (
        <Fragment key={item.id}>
          {item.dividerBefore && (
            <span aria-hidden="true" className="mx-2.5 my-1.5 h-px bg-neutral-900/10" />
          )}
          <DockIcon
            item={item}
            isActive={item.id === activeId}
            isStill={isStill}
            pillId={pillId}
            pointerY={pointerY}
          />
        </Fragment>
      ))}
    </nav>
  );
}
