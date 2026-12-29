const RINGS = [
  { x: 20, y: 11.4, color: 'stroke-received' },
  { x: 28.4, y: 25.9, color: 'stroke-issued' },
  { x: 11.6, y: 25.9, color: 'stroke-stock' },
];

export function BrandMark({ className = 'size-9', white = false }: BrandMarkProps) {
  return (
    <svg className={`logo ${className}`} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <g className="logo-orbit">
        {RINGS.map(({ x, y, color }) => (
          <g key={color} transform={`translate(${x} ${y})`}>
            <circle
              className={`logo-ring ${white ? 'stroke-white' : color}`}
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

interface BrandMarkProps {
  className?: string;
  white?: boolean;
}

export function BrandName() {
  return (
    <span className="grid leading-tight">
      <span className="text-[0.95rem] font-semibold tracking-[-0.02em] whitespace-nowrap sm:text-base">
        RPP Infra Projects Limited
      </span>
      <span className="text-sm text-soft">Material Management</span>
    </span>
  );
}
