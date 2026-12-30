import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import type { SiteProfile } from '../data/types';
import { formatWholeRupees } from '../lib/format';
import { useIsWide } from '../useIsWide';
import { BILLED, Delivery, Finder, PaperSlip, Posters, Repair, Slider, Yard } from './scenes';
import { REVEAL, StoryFrame, type Ink } from './StoryFrame';

const PIPE_WITH_GST_PAISE = 1711_00;

interface Scene {
  name: string;
  look: string;
  ink: Ink;
  title: string;
  text: string;
  control?: ReactNode;
  stage: ReactNode;
}

interface StoryProps {
  profile: SiteProfile;
  onFinish: () => void;
  onSkip: () => void;
}

const Pill = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    onClick={onClick}
    className="h-12 w-fit cursor-pointer rounded-full bg-[#fff] px-6 text-base font-semibold text-[#10201a] transition-transform hover:scale-[1.03]"
  >
    {children}
  </button>
);

export function Story({ profile, onFinish, onSkip }: StoryProps) {
  const isStill = Boolean(useReducedMotion());
  const isWide = useIsWide();
  const [step, setStep] = useState(0);
  const [received, setReceived] = useState(BILLED);
  const [issued, setIssued] = useState(0);
  const [isFixed, setIsFixed] = useState(false);
  const [prints, setPrints] = useState(0);

  const missing = BILLED - received;
  const left = received - issued;

  const scenes: Scene[] = [
    {
      name: 'Welcome',
      look: '',
      ink: 'page',
      title: `Welcome to ${profile.site.name}, ${profile.username}.`,
      text: 'You write down what arrives and what is used, and the app does the counting. Take one minute and try it. Nothing here is saved.',
      stage: <Posters />,
    },
    {
      name: 'Receive',
      look: 'mesh-received',
      ink: 'light',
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
              ? `${missing} missing, worth ₹${formatWholeRupees(missing * PIPE_WITH_GST_PAISE)}. You caught it, and the office sees it in red.`
              : 'All 100 are here. Drag it down to see what happens when some are missing.'}
          </p>
        </>
      ),
      stage: <Delivery received={received} />,
    },
    {
      name: 'Issue',
      look: 'mesh-issued',
      ink: 'dark',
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
    {
      name: 'Correct',
      look: 'mesh-stock',
      ink: 'light',
      title: 'A mistake is easy to put right.',
      text: 'Someone typed 51 instead of 15. It happens to everyone.',
      control: (
        <Pill onClick={() => setIsFixed(!isFixed)}>
          {isFixed ? 'Show the mistake again' : 'Correct it to 15'}
        </Pill>
      ),
      stage: <Repair isFixed={isFixed} />,
    },
    {
      name: 'Find',
      look: 'mesh-received',
      ink: 'light',
      title: 'Ask for anything.',
      text: isWide
        ? 'Press Ctrl+K on any page and type a few letters. It finds materials, sites, bills and suppliers.'
        : 'Type a few letters in the search box above any list. It finds materials, bills and suppliers.',
      stage: <Finder />,
    },
    {
      name: 'Print',
      look: 'mesh-night',
      ink: 'light',
      title: 'One press, one finished page.',
      text: 'Print any slip, or save it as a PDF, with the bill, the invoice and places to sign.',
      control: (
        <Pill onClick={() => setPrints(prints + 1)}>
          {prints === 0 ? 'Print this slip' : 'Print it again'}
        </Pill>
      ),
      stage: <PaperSlip key={prints} isPrinting={prints > 0} />,
    },
  ];
  const scene = scenes[step] ?? scenes[0]!;

  return (
    <StoryFrame
      names={scenes.map(({ name }) => name)}
      step={step}
      ink={scene.ink}
      title={scene.title}
      text={scene.text}
      control={scene.control}
      startAction="Start the tour"
      onStep={setStep}
      onFinish={onFinish}
      onSkip={onSkip}
      backdrop={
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
      }
      stage={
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
      }
    />
  );
}
