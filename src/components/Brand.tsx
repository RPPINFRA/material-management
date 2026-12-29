import { useId } from 'react';

export function BrandMark({ className = 'size-9' }: { className?: string }) {
  const id = useId();
  const strokes = (color: (name: string) => string) => (
    <>
      <path className="logo-stem" pathLength="1" d="M9.5 34.500V6" stroke={color('stock')} />
      <path
        className="logo-bowl"
        pathLength="1"
        d="M9.5 5.500h11a8.5 8.5 0 0 1 0 17h-11"
        stroke={color('received')}
      />
      <path className="logo-leg" pathLength="1" d="m19.5 22.5 11 12" stroke={color('issued')} />
    </>
  );
  return (
    <svg
      className={`logo shrink-0 ${className}`}
      viewBox="0 0 40 40"
      fill="none"
      strokeWidth="7.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${id}received`}
          x1="8"
          y1="4"
          x2="30"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#0050c8" />
          <stop offset="0.5" stopColor="#0288d1" />
          <stop offset="1" stopColor="#19d3e6" />
        </linearGradient>
        <linearGradient
          id={`${id}issued`}
          x1="18"
          y1="21"
          x2="32"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#ff8f00" />
          <stop offset="0.55" stopColor="#ffb300" />
          <stop offset="1" stopColor="#ffe45c" />
        </linearGradient>
        <linearGradient
          id={`${id}stock`}
          x1="10"
          y1="8"
          x2="10"
          y2="37"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#0b4a35" />
          <stop offset="0.5" stopColor="#29a87a" />
          <stop offset="1" stopColor="#91ddb5" />
        </linearGradient>
        <linearGradient id={`${id}light`}>
          <stop stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}shape`} maskUnits="userSpaceOnUse" x="0" y="0" width="40" height="40">
          {strokes(() => '#fff')}
        </mask>
      </defs>
      {strokes((name) => `url(#${id}${name})`)}
      <g mask={`url(#${id}shape)`}>
        <rect
          className="logo-light"
          x="-16"
          y="-6"
          width="13"
          height="52"
          fill={`url(#${id}light)`}
        />
      </g>
    </svg>
  );
}

export function BrandName() {
  return (
    <span className="grid leading-tight">
      <span className="text-[13px] font-semibold tracking-tight whitespace-nowrap md:text-[15px]">
        RPP Infra Projects Limited
      </span>
      <span className="text-xs text-neutral-500">Material Management</span>
    </span>
  );
}
