import {
  forwardRef,
  useCallback,
  useId,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Link } from 'react-router';
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const PILL_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.85,
};

const HOVER_SPRING = {
  type: 'spring' as const,
  stiffness: 480,
  damping: 36,
  mass: 0.7,
};

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

function HomeDuotoneIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="h-[18px] w-[18px]"
    >
      <path
        d="M3.5 9.15L10 3.75L16.5 9.15V15.25C16.5 16.08 15.83 16.75 15 16.75H5C4.17 16.75 3.5 16.08 3.5 15.25V9.15Z"
        fill="currentColor"
        fillOpacity={active ? 0.18 : 0.06}
        className="transition-[fill-opacity] duration-250"
      />
      <path
        d="M3.5 9.15L10 3.75L16.5 9.15V15.25C16.5 16.08 15.83 16.75 15 16.75H5C4.17 16.75 3.5 16.08 3.5 15.25V9.15Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.25 16.75V12.6C8.25 12.05 8.7 11.6 9.25 11.6H10.75C11.3 11.6 11.75 12.05 11.75 12.6V16.75"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ExploreDuotoneIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="h-[18px] w-[18px]"
    >
      <circle
        cx="10"
        cy="10"
        r="7.25"
        fill="currentColor"
        fillOpacity={active ? 0.14 : 0.05}
        stroke="currentColor"
        strokeWidth="1.5"
        className="transition-[fill-opacity] duration-250"
      />
      <path
        d="M12.95 7.05L11.2 11.2L7.05 12.95L8.8 8.8L12.95 7.05Z"
        fill="currentColor"
        fillOpacity={active ? 0.35 : 0.12}
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
        style={{
          transformOrigin: '10px 10px',
          transform: active ? 'rotate(18deg)' : 'rotate(0deg)',
        }}
        className="transition-[transform,fill-opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
      />
    </svg>
  );
}

function ProjectsDuotoneIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="h-[18px] w-[18px]"
    >
      <path
        d="M10 3.25L16.5 6.85L10 10.45L3.5 6.85L10 3.25Z"
        fill="currentColor"
        fillOpacity={active ? 0.22 : 0.08}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        style={{ transform: active ? 'translateY(-0.5px)' : 'translateY(0)' }}
        className="transition-[transform,fill-opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
      />
      <path
        d="M3.5 10.25L10 13.85L16.5 10.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 13.5L10 17.1L16.5 13.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transform: active ? 'translateY(0.5px)' : 'translateY(0)' }}
        className="transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
      />
    </svg>
  );
}

function InboxDuotoneIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="h-[18px] w-[18px]"
    >
      <path
        d="M3.25 11.25H6.85L8 12.95H12L13.15 11.25H16.75V14C16.75 15.24 15.74 16.25 14.5 16.25H5.5C4.26 16.25 3.25 15.24 3.25 14V11.25Z"
        fill="currentColor"
        fillOpacity={active ? 0.22 : 0.08}
        className="transition-[fill-opacity] duration-250"
      />
      <rect
        x="3.25"
        y="3.75"
        width="13.5"
        height="12.5"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M3.5 11.25H6.85L8 12.95H12L13.15 11.25H16.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SavedDuotoneIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="h-[18px] w-[18px]"
    >
      <path
        d="M5.5 4.25C5.5 3.28 6.28 2.5 7.25 2.5H12.75C13.72 2.5 14.5 3.28 14.5 4.25V16.85C14.5 17.4 13.88 17.71 13.45 17.38L10.35 15.02Q10 14.75 9.65 15.02L6.55 17.38C6.12 17.71 5.5 17.4 5.5 16.85V4.25Z"
        fill="currentColor"
        fillOpacity={active ? 0.22 : 0.07}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="transition-[fill-opacity] duration-250"
      />
      <path
        d="M7.75 5.5H12.25"
        stroke="currentColor"
        strokeOpacity={active ? 0.65 : 0.35}
        strokeWidth="1.25"
        strokeLinecap="round"
        className="transition-[stroke-opacity] duration-250"
      />
    </svg>
  );
}

function SlidersDuotoneIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="h-[18px] w-[18px]"
    >
      <path
        d="M3.5 6.5H16.5M3.5 13.5H16.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <g
        style={{ transform: active ? 'translateX(4.5px)' : 'translateX(0px)' }}
        className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
      >
        <circle cx="7.75" cy="6.5" r="2.25" fill="var(--app-dock-knob-bg, #ffffff)" />
        <circle
          cx="7.75"
          cy="6.5"
          r="2.25"
          fill="currentColor"
          fillOpacity={active ? 0.22 : 0.08}
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </g>
      <g
        style={{ transform: active ? 'translateX(-4.5px)' : 'translateX(0px)' }}
        className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
      >
        <circle cx="12.25" cy="13.5" r="2.25" fill="var(--app-dock-knob-bg, #ffffff)" />
        <circle
          cx="12.25"
          cy="13.5"
          r="2.25"
          fill="currentColor"
          fillOpacity={active ? 0.22 : 0.08}
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </g>
    </svg>
  );
}

export type AppDockItem = Readonly<{
  id: string;
  title: string;
  icon: ReactNode | ((state: { active: boolean }) => ReactNode);
  href?: string;
  dividerBefore?: boolean;
  onSelect?: () => void;
}>;

export type AppDockProps = Readonly<
  {
    items?: readonly AppDockItem[];
    activeId?: string;
    defaultActiveId?: string;
    onActiveChange?: (id: string) => void;
    expandActive?: boolean;
    isVertical?: boolean;
    dockClassName?: string;
  } & Omit<ComponentPropsWithoutRef<'div'>, 'children'>
>;

const DEFAULT_ITEMS: readonly AppDockItem[] = [
  {
    id: 'home',
    title: 'Home',
    icon: ({ active }) => <HomeDuotoneIcon active={active} />,
  },
  {
    id: 'explore',
    title: 'Explore',
    icon: ({ active }) => <ExploreDuotoneIcon active={active} />,
  },
  {
    id: 'projects',
    title: 'Projects',
    icon: ({ active }) => <ProjectsDuotoneIcon active={active} />,
  },
  {
    id: 'inbox',
    title: 'Inbox',
    icon: ({ active }) => <InboxDuotoneIcon active={active} />,
  },
  {
    id: 'saved',
    title: 'Saved',
    icon: ({ active }) => <SavedDuotoneIcon active={active} />,
  },
  {
    id: 'settings',
    title: 'Settings',
    dividerBefore: true,
    icon: ({ active }) => <SlidersDuotoneIcon active={active} />,
  },
];

const SLIM_WIDTH = 60;
const OPEN_WIDTH = 214;

interface DockActionProps {
  item: AppDockItem;
  isActive: boolean;
  isHovered: boolean;
  expandActive: boolean;
  isVertical: boolean;
  showLabels: boolean;
  activePillId: string;
  hoverPillId: string;
  reducedMotion: boolean;
  onSelect: () => void;
  onHoverStart: () => void;
  onFocusItem: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

function DockAction({
  item,
  isActive,
  isHovered,
  expandActive,
  isVertical,
  showLabels,
  activePillId,
  hoverPillId,
  reducedMotion,
  onSelect,
  onHoverStart,
  onFocusItem,
  onKeyDown,
}: DockActionProps) {
  const showTooltip = !isVertical && isHovered && (!isActive || !expandActive);
  const showLabel = isVertical ? showLabels : isActive;
  const renderedIcon =
    typeof item.icon === 'function' ? item.icon({ active: isActive }) : item.icon;

  const content = (
    <>
      {isHovered && !isActive && (
        <motion.span
          layoutId={hoverPillId}
          aria-hidden="true"
          transition={reducedMotion ? { duration: 0.1 } : HOVER_SPRING}
          className="pointer-events-none absolute inset-0 rounded-[13px] bg-black/[0.045]"
        />
      )}
      {isActive && (
        <motion.span
          layoutId={activePillId}
          aria-hidden="true"
          transition={reducedMotion ? { duration: 0.12 } : PILL_SPRING}
          className="pointer-events-none absolute inset-0 rounded-[13px] bg-white shadow-[0_2px_8px_-2px_rgba(24,24,27,0.12),0_1px_2px_rgba(24,24,27,0.06),inset_0_1px_0_var(--sheen)]"
        />
      )}
      <AnimatePresence>
        {showTooltip && (
          <motion.span
            initial={
              reducedMotion ? { opacity: 1, y: 0, x: '-50%' } : { opacity: 0, y: 5, x: '-50%' }
            }
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 3, x: '-50%' }}
            transition={{ duration: 0.15, ease: EASE_OUT }}
            className="pointer-events-none absolute -top-9 left-1/2 z-30 block w-fit rounded-[7px] bg-neutral-950 px-2.5 py-1 text-fine leading-none font-medium tracking-[-0.01em] whitespace-nowrap text-white shadow-[0_6px_16px_-4px_rgba(0,0,0,0.32)]"
          >
            {item.title}
          </motion.span>
        )}
      </AnimatePresence>
      <span
        className={cx(
          'relative z-10 flex items-center justify-center px-2.5 transition-transform duration-150 group-active:translate-y-[0.5px]',
          isActive && expandActive && 'pr-3',
        )}
      >
        <span
          className={cx(
            'flex shrink-0 items-center justify-center transition-colors duration-200',
            isActive ? 'text-neutral-950' : 'text-neutral-500 group-hover:text-neutral-800',
          )}
        >
          {renderedIcon}
        </span>

        {expandActive && (
          <motion.span
            initial={false}
            animate={{
              width: isVertical || isActive ? 'auto' : 0,
              opacity: showLabel ? 1 : 0,
            }}
            transition={{
              width: {
                duration: reducedMotion ? 0 : 0.28,
                ease: EASE_OUT,
              },
              opacity: {
                duration: reducedMotion ? 0 : showLabel ? 0.2 : 0.1,
                delay: reducedMotion ? 0 : showLabel ? 0.05 : 0,
              },
            }}
            aria-hidden
            className="inline-flex overflow-hidden"
          >
            <span className="pl-2 text-body leading-5 font-medium tracking-[-0.015em] whitespace-nowrap text-current">
              {item.title}
            </span>
          </motion.span>
        )}
      </span>
    </>
  );

  const sharedClassName =
    'group relative flex cursor-pointer items-center rounded-[13px] outline-none select-none focus-visible:ring-2 focus-visible:ring-neutral-900/20 focus-visible:ring-offset-1 ' +
    (isVertical ? 'h-11 justify-start px-[3px]' : 'h-10 min-w-10 justify-center');

  const isRealLink = Boolean(item.href && item.href !== '#');

  if (isRealLink && item.href) {
    return (
      <Link
        to={item.href}
        data-dock-item={item.id}
        aria-label={item.title}
        aria-current={isActive ? 'page' : undefined}
        onClick={onSelect}
        onMouseEnter={onHoverStart}
        onFocus={onFocusItem}
        onKeyDown={onKeyDown}
        className={sharedClassName}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      data-dock-item={item.id}
      aria-label={item.title}
      aria-current={isActive ? 'page' : undefined}
      onClick={onSelect}
      onMouseEnter={onHoverStart}
      onFocus={onFocusItem}
      onKeyDown={onKeyDown}
      className={cx(sharedClassName, 'border-0 bg-transparent p-0')}
    >
      {content}
    </button>
  );
}

export const AppDock = forwardRef<HTMLDivElement, AppDockProps>(
  (
    {
      className,
      dockClassName,
      items = DEFAULT_ITEMS,
      activeId: controlledActiveId,
      defaultActiveId,
      onActiveChange,
      expandActive = true,
      isVertical = false,
      ...props
    },
    ref,
  ) => {
    const [uncontrolledActiveId, setUncontrolledActiveId] = useState<string>(
      () => defaultActiveId ?? items[0]?.id ?? '',
    );
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [isWideOpen, setIsWideOpen] = useState(false);

    const isControlled = controlledActiveId !== undefined;
    const activeId = isControlled ? controlledActiveId : uncontrolledActiveId;

    const navRef = useRef<HTMLElement | null>(null);
    const reducedMotion = Boolean(useReducedMotion());

    const rawId = useId();
    const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
    const activePillId = `app-dock-active-${safeId}`;
    const hoverPillId = `app-dock-hover-${safeId}`;

    const pointerX = useMotionValue(-160);
    const sheenOpacity = useMotionValue(0);
    const topSheen = useMotionTemplate`radial-gradient(110px circle at ${pointerX}px 0px, var(--sheen), transparent 72%)`;

    const handleNavMouseMove = useCallback(
      (event: MouseEvent<HTMLElement>) => {
        if (reducedMotion || !navRef.current) return;
        const rect = navRef.current.getBoundingClientRect();
        pointerX.set(event.clientX - rect.left);
        sheenOpacity.set(1);
      },
      [pointerX, reducedMotion, sheenOpacity],
    );

    const handleNavMouseLeave = useCallback(() => {
      setHoveredId(null);
      sheenOpacity.set(0);
    }, [sheenOpacity]);

    const handleSelect = useCallback(
      (item: AppDockItem) => {
        if (!isControlled) {
          setUncontrolledActiveId(item.id);
        }
        onActiveChange?.(item.id);
        item.onSelect?.();
      },
      [isControlled, onActiveChange],
    );

    const handleItemKeyDown = useCallback(
      (event: KeyboardEvent<HTMLElement>, index: number) => {
        let nextIndex: number | null = null;

        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          nextIndex = (index + 1) % items.length;
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          nextIndex = (index - 1 + items.length) % items.length;
        } else if (event.key === 'Home') {
          nextIndex = 0;
        } else if (event.key === 'End') {
          nextIndex = items.length - 1;
        }

        if (nextIndex !== null) {
          event.preventDefault();
          const nextItem = items[nextIndex];
          if (!nextItem) return;
          const el = navRef.current?.querySelector<HTMLElement>(
            `[data-dock-item="${nextItem.id}"]`,
          );
          el?.focus();
        }
      },
      [items],
    );

    return (
      <div
        ref={ref}
        data-slot="app-dock"
        className={cx('relative overflow-visible pt-10 lg:pt-0 ', className)}
        {...props}
      >
        <LayoutGroup id={`app-dock-group-${safeId}`}>
          <motion.nav
            ref={navRef}
            layout={!reducedMotion && !isVertical}
            animate={isVertical ? { width: isWideOpen ? OPEN_WIDTH : SLIM_WIDTH } : undefined}
            initial={false}
            onPointerEnter={() => setIsWideOpen(true)}
            onPointerLeave={() => setIsWideOpen(false)}
            onFocus={(event) => {
              if (event.target.matches(':focus-visible')) setIsWideOpen(true);
            }}
            transition={{
              layout: { duration: reducedMotion ? 0 : 0.28, ease: EASE_OUT },
              width: reducedMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 380, damping: 34, mass: 0.8 },
            }}
            aria-label="App navigation"
            onMouseMove={handleNavMouseMove}
            onMouseLeave={handleNavMouseLeave}
            onBlur={(event) => {
              if (!navRef.current?.contains(event.relatedTarget)) {
                setHoveredId(null);
                setIsWideOpen(false);
              }
            }}
            style={
              {
                '--app-dock-knob-bg': 'var(--color-white)',
              } as React.CSSProperties
            }
            className={cx(
              'relative flex gap-1 backdrop-blur-2xl transition-colors duration-200',
              isVertical
                ? 'flex-col items-stretch overflow-hidden rounded-[22px] p-2'
                : 'mx-auto w-fit items-center rounded-[18px] p-1.5',
              isVertical && isWideOpen ? 'bg-white/88' : 'bg-track',
              'shadow-[0_18px_40px_-14px_rgba(24,24,27,0.14),0_4px_12px_-3px_rgba(24,24,27,0.06),inset_0_1px_0_var(--sheen),inset_0_-1px_2px_rgba(24,24,27,0.04)]',
              '',
              dockClassName,
            )}
          >
            <motion.span
              aria-hidden="true"
              style={{ background: topSheen, opacity: sheenOpacity }}
              className="pointer-events-none absolute inset-x-3 top-0 h-[1.5px] rounded-full transition-opacity duration-300"
            />

            {items.map((item, index) => {
              const isActive = item.id === activeId;
              const isHovered = item.id === hoveredId;

              return (
                <div
                  key={item.id}
                  className={isVertical ? 'grid grid-cols-[minmax(0,1fr)]' : 'flex items-center'}
                >
                  {item.dividerBefore && index > 0 && (
                    <span
                      aria-hidden="true"
                      className={cx(
                        'rounded-full bg-neutral-900/10',
                        isVertical ? 'mx-2.5 my-2 h-px' : 'mx-1.5 h-5 w-px',
                      )}
                    />
                  )}
                  <DockAction
                    item={item}
                    isActive={isActive}
                    isHovered={isHovered}
                    expandActive={expandActive}
                    isVertical={isVertical}
                    showLabels={isWideOpen}
                    activePillId={activePillId}
                    hoverPillId={hoverPillId}
                    reducedMotion={reducedMotion}
                    onSelect={() => handleSelect(item)}
                    onHoverStart={() => setHoveredId(item.id)}
                    onFocusItem={() => setHoveredId(item.id)}
                    onKeyDown={(e) => handleItemKeyDown(e, index)}
                  />
                </div>
              );
            })}
          </motion.nav>
        </LayoutGroup>
      </div>
    );
  },
);

AppDock.displayName = 'AppDock';
