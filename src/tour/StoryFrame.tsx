import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { BrandMark, BrandName } from '../components/Brand';

export const REVEAL = { duration: 0.95, ease: [0.65, 0, 0.2, 1] } as const;

export type Ink = 'page' | 'light' | 'dark';

const INKS: Record<Ink, { text: string; quiet: string; main: string }> = {
  page: {
    text: 'text-neutral-900',
    quiet: 'bg-neutral-200 hover:bg-neutral-300',
    main: 'bg-neutral-950 text-white',
  },
  light: {
    text: 'text-[#fff]',
    quiet: 'bg-[#06142b]/35 hover:bg-[#06142b]/50',
    main: 'bg-[#fff] text-[#111827]',
  },
  dark: {
    text: 'text-[#3a2000]',
    quiet: 'bg-current/8 hover:bg-current/15',
    main: 'bg-[#1e1605] text-[#fff]',
  },
};

interface StoryFrameProps {
  names: string[];
  step: number;
  ink: Ink;
  title: string;
  text: string;
  control?: ReactNode;
  stage: ReactNode;
  backdrop: ReactNode;
  startAction: string;
  onStep: (step: number) => void;
  onFinish: () => void;
  onSkip: () => void;
}

export function StoryFrame({
  names,
  step,
  ink,
  title,
  text,
  control,
  stage,
  backdrop,
  startAction,
  onStep,
  onFinish,
  onSkip,
}: StoryFrameProps) {
  const isStill = Boolean(useReducedMotion());
  const titleRef = useRef<HTMLHeadingElement>(null);
  const isLast = step === names.length - 1;
  const name = names[step] ?? '';
  const look = INKS[ink];

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, [step]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onSkip();
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === 'ArrowRight' && !isLast) onStep(step + 1);
      if (event.key === 'ArrowLeft' && step > 0) onStep(step - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isLast, onSkip, onStep, step]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="App tour"
      className={`fixed inset-0 z-[90] overflow-x-hidden overflow-y-auto transition-colors duration-200 ${look.text}`}
      initial={{ clipPath: 'circle(150% at 60px 50px)' }}
      exit={isStill ? { opacity: 0 } : { clipPath: 'circle(0% at 60px 50px)' }}
      transition={REVEAL}
    >
      <LayoutGroup id="tour">
        <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden bg-page">
          <div className="absolute inset-0" style={{ background: 'var(--backdrop)' }} />
          {backdrop}
        </div>
        <div className="mx-auto grid min-h-dvh max-w-[88rem] grid-rows-[auto_1fr_auto] px-5 py-5 sm:px-8 lg:px-14 lg:py-8">
          <header className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2.5 [&_.text-neutral-500]:text-current! [&_.text-neutral-500]:opacity-75">
              <span className={ink === 'page' ? '' : 'rounded-xl bg-[#fff] p-1.5'}>
                <BrandMark className="size-8" />
              </span>
              <BrandName />
            </span>
            <button
              type="button"
              onClick={onSkip}
              className={`h-10 cursor-pointer rounded-full px-5 text-sm font-medium ${look.quiet}`}
            >
              Skip
            </button>
          </header>

          <div className="grid items-center gap-6 py-4 max-lg:content-center lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14 lg:py-6">
            <div className="tour-words grid max-w-xl gap-5 max-lg:order-2 lg:gap-7">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={name}
                  className="grid gap-4 lg:gap-5"
                  initial={isStill ? false : { opacity: 0, y: 22, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={isStill ? { opacity: 0 } : { opacity: 0, y: -14, filter: 'blur(6px)' }}
                  transition={{ duration: isStill ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
                >
                  <h1
                    ref={titleRef}
                    tabIndex={-1}
                    className="text-[clamp(2.1rem,5.2vw,4.5rem)]! leading-[1.02]! tracking-[-0.045em]! text-balance outline-none"
                  >
                    {title}
                  </h1>
                  <p className="max-w-lg text-lg leading-snug lg:text-xl">{text}</p>
                  {control && <div className="mt-2 grid max-w-md gap-4">{control}</div>}
                </motion.div>
              </AnimatePresence>
            </div>
            {stage}
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <ol className="flex flex-1 gap-2 max-sm:order-2 max-sm:basis-full sm:max-w-xl">
              {names.map((label, index) => (
                <li key={label} className="flex-1">
                  <button
                    type="button"
                    aria-label={`${label}, ${index + 1} of ${names.length}`}
                    aria-current={index === step ? 'step' : undefined}
                    onClick={() => onStep(index)}
                    className="grid w-full cursor-pointer gap-2 py-2 text-left text-sm font-medium"
                  >
                    <span className="block h-1 overflow-hidden rounded-full bg-current/25">
                      <span
                        className="block h-full origin-left rounded-full bg-current transition-transform duration-500"
                        style={{ transform: `scaleX(${index <= step ? 1 : 0})` }}
                      />
                    </span>
                    <span className={`max-lg:hidden ${index === step ? '' : 'opacity-70'}`}>
                      {label}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="flex gap-2.5 max-sm:w-full">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => onStep(step - 1)}
                  className={`h-14 cursor-pointer rounded-full px-6 text-base font-medium ${look.quiet}`}
                >
                  Back
                </button>
              )}
              <button
                type="button"
                onClick={() => (isLast ? onFinish() : onStep(step + 1))}
                className={`h-14 cursor-pointer rounded-full px-8 text-base font-semibold transition-transform hover:scale-[1.03] active:scale-[0.98] max-sm:flex-1 ${look.main}`}
              >
                {step === 0 ? startAction : isLast ? 'Show me around' : 'Next'}
              </button>
            </div>
          </footer>
        </div>
      </LayoutGroup>
    </motion.div>
  );
}
