const RINGS = [
  { x: 20, y: 11.4, color: 'stroke-neutral-950' },
  { x: 28.4, y: 25.9, color: 'stroke-issued' },
  { x: 11.6, y: 25.9, color: 'stroke-neutral-950' },
];

export function BrandMark({ className = 'size-9' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <g className="logo-orbit">
        {RINGS.map(({ x, y, color }) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <circle
              className={`logo-ring ${color}`}
              r="5.8"
              strokeWidth="3.7"
              strokeLinecap="round"
              pathLength="100"
              strokeDasharray="74 26"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}

export function BrandName() {
  return (
    <span className="grid leading-tight">
      <span className="text-[13px] font-semibold tracking-tight whitespace-nowrap md:text-sm">
        RPP Infra Projects Limited
      </span>
      <span className="text-xs text-neutral-500">Material Management</span>
    </span>
  );
}
