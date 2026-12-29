export function BrandMark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="12" className="stroke-line" strokeWidth="5" />
      <circle
        cx="16"
        cy="16"
        r="12"
        className="stroke-received"
        strokeWidth="5"
        strokeLinecap="round"
        pathLength="100"
        strokeDasharray="68 100"
        transform="rotate(-90 16 16)"
      />
      <circle cx="16" cy="16" r="3.4" className="fill-issued" />
    </svg>
  );
}
