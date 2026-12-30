import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import type { Profile } from '../data/types';
import { useIsWide } from '../useIsWide';
import { Slider } from './scenes';
import { StoryFrame } from './StoryFrame';
import {
  HistoryBoard,
  ReportBoard,
  ShortBoard,
  SitesBoard,
  StockBoard,
  STOCK_LEFT,
  STOCK_TOTAL,
  TotalBoard,
  WALL,
  type BoardName,
} from './wall';

const FLY = { duration: 1.35, ease: [0.7, 0, 0.15, 1] } as const;

interface Chapter {
  name: string;
  board: BoardName | 'all';
  title: string;
  text: string;
  control?: ReactNode;
}

function greeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  return hour < 17 ? 'Good afternoon' : 'Good evening';
}

function useWindowSize() {
  const read = () => ({ width: window.innerWidth, height: window.innerHeight });
  const [size, setSize] = useState(read);
  useEffect(() => {
    const onResize = () => setSize(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

function aim(board: BoardName | 'all', width: number, height: number, isWide: boolean) {
  const isFar = board === 'all';
  const target = isFar ? { x: 0, y: 0, ...WALL.size } : WALL.boards[board];
  const room = isWide
    ? {
        width: width * (isFar ? 0.52 : 0.46),
        height: height * 0.7,
        x: width * 0.72,
        y: height * 0.47,
      }
    : { width: width * (isFar ? 0.96 : 0.92), height: height * 0.4, x: width / 2, y: height * 0.3 };
  const scale = Math.min(room.width / target.width, room.height / target.height, 1.25);
  return {
    x: room.x - (target.x + target.width / 2) * scale,
    y: room.y - (target.y + target.height / 2) * scale,
    scale,
  };
}

interface AdminStoryProps {
  profile: Profile;
  onFinish: () => void;
  onSkip: () => void;
}

export function AdminStory({ profile, onFinish, onSkip }: AdminStoryProps) {
  const isStill = Boolean(useReducedMotion());
  const isWide = useIsWide();
  const { width, height } = useWindowSize();
  const [step, setStep] = useState(0);
  const [limit, setLimit] = useState(150);
  const [hello] = useState(() => greeting(new Date().getHours()));
  const isLow = limit > STOCK_LEFT;

  const chapters: Chapter[] = [
    {
      name: 'Welcome',
      board: 'all',
      title: `${hello}, ${profile.username}.`,
      text: 'This is your whole company on one wall. Come closer and watch it work.',
    },
    {
      name: 'Total',
      board: 'total',
      title: 'It adds up while they work.',
      text: 'Every slip a site saves lands here: what was received, what is issued and what is left, with GST.',
    },
    {
      name: 'Sites',
      board: 'sites',
      title: 'Big sites have smaller ones inside.',
      text: 'BHEL holds Varanasi and Kodarma. See them as one, or each on its own.',
    },
    {
      name: 'Missing',
      board: 'short',
      title: 'Billed, but it never arrived.',
      text: 'The app compares every bill with the count at the gate and shows the difference in rupees.',
    },
    {
      name: 'Stock',
      board: 'stock',
      title: 'Know it before it runs out.',
      text: 'Set your own limit. Drag it past the stock and see what happens.',
      control: (
        <Slider label="Warn me below, in Kg" max={STOCK_TOTAL} value={limit} onChange={setLimit} />
      ),
    },
    {
      name: 'History',
      board: 'history',
      title: 'Nobody can change a number quietly.',
      text: 'Each issue, correction and cancelled slip keeps the old value, the name and the time.',
    },
    {
      name: 'Reports',
      board: 'report',
      title: 'Ready for the meeting.',
      text: 'One press gives you an Excel report with a chart. Another prints any slip, ready to sign.',
    },
    {
      name: 'Ready',
      board: 'all',
      title: 'That is your whole wall.',
      text: 'Now let us walk through the real one. It takes a minute.',
    },
  ];
  const chapter = chapters[step] ?? chapters[0]!;
  const { board } = chapter;
  const isTilted = step === 0 && !isStill;
  const transition = isStill ? { duration: 0 } : FLY;
  const lookOf = (name: BoardName) => ({
    name,
    isActive: board === name,
    isDim: board !== 'all' && board !== name,
  });

  return (
    <StoryFrame
      names={chapters.map(({ name }) => name)}
      step={step}
      ink="page"
      title={chapter.title}
      text={chapter.text}
      control={chapter.control}
      startAction="Come closer"
      onStep={setStep}
      onFinish={onFinish}
      onSkip={onSkip}
      stage={<div aria-hidden="true" className="tour-wall-room max-lg:order-1" />}
      backdrop={
        <div className="absolute inset-0" style={{ perspective: 1800 }}>
          <motion.div
            className="absolute inset-0"
            style={{ transformOrigin: isWide ? '72% 50%' : '50% 30%' }}
            initial={isStill ? false : { rotateX: 48, rotateZ: -22, y: 260, opacity: 0 }}
            animate={{
              rotateX: isTilted ? 34 : 0,
              rotateZ: isTilted ? -14 : 0,
              y: 0,
              opacity: 1,
            }}
            transition={isStill ? { duration: 0 } : { ...FLY, duration: step === 0 ? 1.8 : 1.35 }}
          >
            <motion.div
              className="absolute top-0 left-0"
              style={{ ...WALL.size, originX: 0, originY: 0 }}
              initial={false}
              animate={aim(board, width, height, isWide)}
              transition={transition}
            >
              <TotalBoard {...lookOf('total')} />
              <SitesBoard {...lookOf('sites')} />
              <ShortBoard {...lookOf('short')} />
              <StockBoard {...lookOf('stock')} limit={limit} isLow={isLow} />
              <HistoryBoard {...lookOf('history')} />
              <ReportBoard {...lookOf('report')} />
            </motion.div>
          </motion.div>
          <div className="tour-veil absolute inset-0" />
        </div>
      }
    />
  );
}
