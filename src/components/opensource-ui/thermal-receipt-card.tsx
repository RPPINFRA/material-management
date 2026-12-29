import type { ReactNode } from 'react';
import { cn } from './cn';

export interface ReceiptLine {
  key: string;
  name: string;
  detail?: string;
  price: string;
}

export interface ReceiptTotal {
  label: string;
  value: string;
  isStrong?: boolean;
}

interface ThermalReceiptCardProps {
  title: string;
  subtitle?: string;
  meta?: ReactNode;
  items: ReceiptLine[];
  totals: ReceiptTotal[];
  footer?: ReactNode;
  className?: string;
}

const PAPER = '#faf8f2';

export function ThermalReceiptCard({
  title,
  subtitle,
  meta,
  items,
  totals,
  footer,
  className,
}: ThermalReceiptCardProps) {
  return (
    <div className={cn('receipt paper w-full max-w-xs py-2 figures', className)}>
      <div
        className="relative px-5 py-6 text-neutral-800 shadow-[0_18px_40px_-18px_rgba(24,24,27,0.28),0_2px_8px_-2px_rgba(24,24,27,0.08)]"
        style={{ backgroundColor: PAPER }}
      >
        <TornEdge side="top" />
        <div className="text-center">
          <p className="text-body font-bold tracking-[0.14em] uppercase">{title}</p>
          {subtitle && <p className="mt-1 text-xs leading-snug text-neutral-600">{subtitle}</p>}
          {meta && <p className="mt-2 text-fine text-neutral-500">{meta}</p>}
        </div>
        <Divider />
        <div className="space-y-2 text-xs">
          {items.map((item) => (
            <div key={item.key} className="flex justify-between gap-3">
              <span className="min-w-0">
                <span className="block break-words">{item.name}</span>
                {item.detail && (
                  <span className="block text-fine text-neutral-500">{item.detail}</span>
                )}
              </span>
              <span className="shrink-0 tabular-nums">{item.price}</span>
            </div>
          ))}
        </div>
        <Divider />
        <dl className="space-y-1 text-xs">
          {totals.map(({ label, value, isStrong }) => (
            <div
              key={label}
              className={cn(
                'flex justify-between gap-3',
                isStrong ? 'pt-1.5 text-sm font-bold' : 'text-neutral-600',
              )}
            >
              <dt>{label}</dt>
              <dd className="tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {footer && (
          <p className="mt-5 text-center text-fine leading-snug text-neutral-500">{footer}</p>
        )}
        <TornEdge side="bottom" />
      </div>
    </div>
  );
}

function Divider() {
  return <div className="my-4 border-t border-dashed border-neutral-300" />;
}

function TornEdge({ side }: { side: 'top' | 'bottom' }) {
  const isTop = side === 'top';
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-x-0 h-2',
        isTop ? '-top-[7px]' : '-bottom-[7px]',
      )}
      style={{
        backgroundImage: `radial-gradient(circle at 8px ${isTop ? '0' : '8px'}, transparent 6px, ${PAPER} 6.5px)`,
        backgroundSize: '16px 8px',
      }}
    />
  );
}
