import type { CSSProperties, ReactNode } from 'react';
import { useLogo, type Logo } from '../logoChoice';

const LETTER_P = 'M0 0h5l2 2v4.2l-2 2H2.4V16H0zM2.4 2.2V6h1.8l.5-.5V2.7l-.5-.5z';

interface PartProps {
  order: number;
  x?: number;
  y?: number;
  children: ReactNode;
}

const Part = ({ order, x = 0, y = 0, children }: PartProps) => (
  <g
    className="logo-part"
    style={{ '--order': order, '--x': `${x}px`, '--y': `${y}px` } as CSSProperties}
  >
    {children}
  </g>
);

const MARKS: Record<Logo, ReactNode> = {
  'Cut R': (
    <>
      <Part order={0} y={-5}>
        <path d="M10.5 8.5h5v23h-5z" />
      </Part>
      <Part order={1} x={5}>
        <path d="M17 8.5h7.5L30 14v4.2l-5 5h-8v-4.7h5.9l2.1-2.1v-1.1l-2.2-2.1H17z" />
      </Part>
      <Part order={2} y={5}>
        <path d="M19.6 24.7h5.5l4.9 6.8h-5.9z" />
      </Part>
    </>
  ),
  Bridge: (
    <g fill="none" stroke="currentColor" strokeWidth="2.6">
      <Part order={0} y={4}>
        <path d="M10 25.5V31M30 25.5V31" />
      </Part>
      <Part order={1} x={-5}>
        <path d="M5 25.5h30" />
      </Part>
      <Part order={2} y={-5}>
        <path d="M7.5 25.5C11.5 17 15.5 13.2 20 13.2s8.5 3.8 12.5 12.3" />
      </Part>
      <Part order={3} y={-2}>
        <path strokeWidth="1.5" d="M13.3 18.5v7M20 14v11.5M26.7 18.5v7" />
      </Part>
    </g>
  ),
  RPP: (
    <g fillRule="evenodd">
      {[6.5, 16.7, 26.5].map((left, index) => (
        <Part key={left} order={index} y={5}>
          <path
            transform={`translate(${left} 12)`}
            d={LETTER_P + (index === 0 ? 'M2.9 8.9h2.3L7.3 16H4.8z' : '')}
          />
        </Part>
      ))}
    </g>
  ),
};

export function BrandMark({ className = 'size-10' }: { className?: string }) {
  const logo = useLogo();
  return (
    <svg
      key={logo}
      className={`shrink-0 logo ${className}`}
      viewBox="0 0 40 40"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="8.5" className="fill-neutral-900" />
      {MARKS[logo]}
    </svg>
  );
}

export function BrandName() {
  return (
    <span className="grid leading-tight">
      <span className="text-body font-semibold tracking-tight whitespace-nowrap md:text-[15px]">
        RPP Infra Projects Limited
      </span>
      <span className="text-xs text-neutral-500">Material Management</span>
    </span>
  );
}
