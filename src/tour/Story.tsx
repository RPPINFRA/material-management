import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BrandMark, BrandName } from '../components/Brand';
import type { Profile } from '../data/types';
import { formatWholeRupees } from '../lib/format';
import { useIsWide } from '../useIsWide';
import {
  AllSites,
  BILLED,
  Delivery,
  Finder,
  FINDINGS,
  Handover,
  Posters,
  Repair,
  Slider,
  TOUR_SITES,
  Yard,
} from './scenes';

const RATE_PAISE = 1450_00;
const REVEAL = { duration: 0.95, ease: [0.65, 0, 0.2, 1] } as const;

interface Scene {
  name: string;
  look: string;
  ink: string;
  title: string;
  text: string;
  control?: ReactNode;
  stage: ReactNode;
}

interface StoryProps {
  profile: Profile;
  onFinish: () => void;
  onSkip: () => void;
}

const Pill = ({
  isOn,
  onClick,
  children,
}: {
  isOn: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    aria-pressed={isOn}
    onClick={onClick}
    className={`h-11 cursor-pointer rounded-full px-5 text-base font-medium transition-colors ${isOn ? 'bg-[#fff] text-[#10201a]' : 'bg-[#fff]/18 text-[#fff] hover:bg-[#fff]/28'}`}
  >
    {children}
  </button>
);

export function Story({ profile, onFinish, onSkip }: StoryProps) {
  const { role, username } = profile;
  const isStill = Boolean(useReducedMotion());
  const isWide = useIsWide();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(0);
  const [received, setReceived] = useState(BILLED);
  const [issued, setIssued] = useState(0);
  const [sites, setSites] = useState(['north']);
  const [query, setQuery] = useState(FINDINGS[0].query);
  const [isSent, setIsSent] = useState(false);
  const [isFixed, setIsFixed] = useState(false);

  const missing = BILLED - received;
  const left = received - issued;
  const finding = FINDINGS.find((candidate) => candidate.query === query) ?? FINDINGS[0];

  const scenes: Scene[] = [
    {
      name: 'Welcome',
      look: '',
      ink: 'text-neutral-900',
      title:
        profile.role === 'site'
          ? `Welcome to ${profile.site.name}, ${username}.`
          : 'What arrived. What was used. What is left.',
      text:
        role === 'site'
          ? 'You write down what arrives and what is used, and the app does the counting. Take one minute and try it. Nothing here is saved.'
          : 'This app keeps every delivery of every site in one place. Take one minute and try it with your own hands.',
      stage: <Posters />,
    },
    {
      name: 'Receive',
      look: 'mesh-received',
      ink: 'text-[#fff]',
      title: 'Count the truck, not the bill.',
      text: 'The bill says 100 pipes. How many really came off the truck?',
      control: (
        <>
          <Slider
            label="Pipes you counted"
            min={80}
            max={BILLED}
            value={received}
            onChange={(next) => {
              setReceived(next);
              setIssued(Math.min(issued, next));
            }}
          />
          <p role="status" className="min-h-12 text-base">
            {missing > 0
              ? `${missing} missing, worth ₹${formatWholeRupees(missing * RATE_PAISE)}. ${role === 'site' ? 'You caught it, and the office sees it in red.' : 'The Overview shows it in red.'}`
              : 'All 100 are here. Drag it down to see what happens when some are missing.'}
          </p>
        </>
      ),
      stage: <Delivery received={received} />,
    },
    {
      name: 'Issue',
      look: 'mesh-issued',
      ink: 'text-[#3a2000]',
      title: 'Send some to work. The stock counts itself.',
      text: `You have ${received} pipes in the yard. Drag to send them out.`,
      control: (
        <>
          <Slider label="Pipes issued" max={received} value={issued} onChange={setIssued} />
          <p role="status" className="min-h-12 text-base">
            {issued === 0 && 'Nobody has to do the subtraction.'}
            {issued > 0 &&
              left >= received / 4 &&
              `${left} left. Every change keeps a name and a time.`}
            {issued > 0 &&
              left > 0 &&
              left < received / 4 &&
              `Only ${left} left. The app now marks it as low.`}
            {left === 0 && 'Used up. Time to order more.'}
          </p>
        </>
      ),
      stage: <Yard received={received} issued={issued} />,
    },
    ...(role === 'admin'
      ? [
          {
            name: 'All sites',
            look: 'mesh-stock',
            ink: 'text-[#fff]',
            title: 'Every site on one page.',
            text: 'Tap the sites. The bill adds itself up, with GST.',
            control: (
              <div className="flex flex-wrap gap-2.5">
                {TOUR_SITES.map(({ id, name }) => (
                  <Pill
                    key={id}
                    isOn={sites.includes(id)}
                    onClick={() =>
                      setSites(
                        sites.includes(id) ? sites.filter((other) => other !== id) : [...sites, id],
                      )
                    }
                  >
                    {name}
                  </Pill>
                ))}
              </div>
            ),
            stage: <AllSites chosen={sites} />,
          },
        ]
      : [
          {
            name: 'Correct',
            look: 'mesh-stock',
            ink: 'text-[#fff]',
            title: 'A mistake is easy to put right.',
            text: 'Someone typed 51 instead of 15. It happens to everyone.',
            control: (
              <div>
                <Pill isOn onClick={() => setIsFixed(!isFixed)}>
                  {isFixed ? 'Show the mistake again' : 'Correct it to 15'}
                </Pill>
              </div>
            ),
            stage: <Repair isFixed={isFixed} />,
          },
        ]),
    {
      name: 'Find',
      look: 'mesh-received',
      ink: 'text-[#fff]',
      title: 'Ask for anything.',
      text: isWide
        ? 'Press Ctrl+K on any page and type a few letters. Try one of these.'
        : 'Type a few letters in the search box above any list. Try one of these.',
      control: (
        <div className="flex flex-wrap gap-2.5">
          {FINDINGS.map((option) => (
            <Pill
              key={option.query}
              isOn={option.query === query}
              onClick={() => setQuery(option.query)}
            >
              {option.query}
            </Pill>
          ))}
        </div>
      ),
      stage: <Finder key={finding.query} finding={finding} />,
    },
    {
      name: 'Keep safe',
      look: 'mesh-night',
      ink: 'text-[#fff]',
      title: 'Your slips stay on this device.',
      text:
        role === 'admin'
          ? 'Nothing goes to the internet. Save a backup on each site’s device and add the files here, to keep them safe and see all sites together.'
          : 'Nothing goes to the internet, and clearing the browser deletes them. Ask your administrator to save a backup every week.',
      control: (
        <div>
          <Pill isOn onClick={() => setIsSent(!isSent)}>
            {isSent ? 'Play it again' : 'Send the backup to the office'}
          </Pill>
        </div>
      ),
      stage: <Handover isSent={isSent} />,
    },
  ];
  const scene = scenes[step] ?? scenes[0]!;
  const isLast = step === scenes.length - 1;
  const quiet =
    scene.ink === 'text-[#fff]'
      ? 'bg-[#06142b]/35 hover:bg-[#06142b]/50'
      : 'bg-current/8 hover:bg-current/15';

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, [step]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const isSliding = event.target instanceof HTMLInputElement;
      if (event.key === 'Escape') onSkip();
      if (isSliding) return;
      if (event.key === 'ArrowRight' && !isLast) setStep(step + 1);
      if (event.key === 'ArrowLeft' && step > 0) setStep(step - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isLast, onSkip, step]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="App tour"
      className={`fixed inset-0 z-[90] overflow-x-hidden overflow-y-auto transition-colors duration-200 ${scene.ink}`}
      initial={{ clipPath: 'circle(150% at 60px 50px)' }}
      exit={isStill ? { opacity: 0 } : { clipPath: 'circle(0% at 60px 50px)' }}
      transition={REVEAL}
    >
      <LayoutGroup id="tour">
        <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden bg-page">
          <div className="absolute inset-0" style={{ background: 'var(--backdrop)' }} />
          <AnimatePresence>
            {scene.look && (
              <motion.div
                key={scene.name}
                {...(step === 1 && !isStill && { layoutId: 'tour-received' })}
                className={`mesh ${scene.look} absolute! inset-0`}
                style={{ borderRadius: 0 }}
                initial={isStill || step === 1 ? false : { clipPath: 'circle(0% at 12% 88%)' }}
                animate={{ clipPath: 'circle(150% at 12% 88%)' }}
                exit={
                  isStill || step === 0
                    ? { opacity: 0 }
                    : { opacity: 0.99, transition: { duration: 0.01, delay: REVEAL.duration } }
                }
                transition={REVEAL}
              />
            )}
          </AnimatePresence>
        </div>
        <div className="mx-auto grid min-h-dvh max-w-[88rem] grid-rows-[auto_1fr_auto] px-5 py-5 sm:px-8 lg:px-14 lg:py-8">
          <header className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2.5 [&_.text-neutral-500]:text-current! [&_.text-neutral-500]:opacity-75">
              <span className={step > 0 ? 'rounded-xl bg-[#fff] p-1.5' : ''}>
                <BrandMark className="size-8" />
              </span>
              <BrandName />
            </span>
            <button
              type="button"
              onClick={onSkip}
              className={`h-10 cursor-pointer rounded-full px-5 text-sm font-medium ${quiet}`}
            >
              Skip
            </button>
          </header>

          <div className="grid items-center gap-6 py-4 max-lg:content-center lg:py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
            <div className="tour-words grid max-w-xl gap-5 max-lg:order-2 lg:gap-7">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={scene.name}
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
                    {scene.title}
                  </h1>
                  <p className="max-w-lg text-lg leading-snug lg:text-xl">{scene.text}</p>
                  {scene.control && <div className="mt-2 grid max-w-md gap-4">{scene.control}</div>}
                </motion.div>
              </AnimatePresence>
            </div>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={scene.name}
                className="grid min-w-0 place-items-center max-lg:order-1"
                initial={isStill ? false : { opacity: 0, scale: 0.94, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.18 } }}
                transition={{ duration: 0.6, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {scene.stage}
              </motion.div>
            </AnimatePresence>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <ol className="flex flex-1 gap-2 max-sm:order-2 max-sm:basis-full sm:max-w-lg">
              {scenes.map(({ name }, index) => (
                <li key={name} className="flex-1">
                  <button
                    type="button"
                    aria-label={`${name}, ${index + 1} of ${scenes.length}`}
                    aria-current={index === step ? 'step' : undefined}
                    onClick={() => setStep(index)}
                    className="group grid w-full cursor-pointer gap-2 py-2 text-left text-sm font-medium"
                  >
                    <span className="block h-1 overflow-hidden rounded-full bg-current/25">
                      <span
                        className="block h-full origin-left rounded-full bg-current transition-transform duration-500"
                        style={{ transform: `scaleX(${index <= step ? 1 : 0})` }}
                      />
                    </span>
                    <span className={`max-lg:hidden ${index === step ? '' : 'opacity-70'}`}>
                      {name}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="flex gap-2.5 max-sm:w-full">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className={`h-14 cursor-pointer rounded-full px-6 text-base font-medium ${quiet}`}
                >
                  Back
                </button>
              )}
              <button
                type="button"
                onClick={() => (isLast ? onFinish() : setStep(step + 1))}
                className={`h-14 cursor-pointer rounded-full px-8 text-base font-semibold transition-transform hover:scale-[1.03] active:scale-[0.98] max-sm:flex-1 ${scene.ink === 'text-[#fff]' ? 'bg-[#fff] text-[#111827]' : 'bg-[#1e1605] text-[#fff]'} ${step === 0 ? 'bg-neutral-950! text-white!' : ''}`}
              >
                {step === 0 ? 'Start the tour' : isLast ? 'Show me around' : 'Next'}
              </button>
            </div>
          </footer>
        </div>
      </LayoutGroup>
    </motion.div>
  );
}
