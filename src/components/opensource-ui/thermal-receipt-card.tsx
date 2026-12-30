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
          <p className="text-base leading-snug font-bold tracking-[0.08em] uppercase">{title}</p>
          {subtitle && (
            <p className="mt-1 text-sm leading-snug font-medium text-neutral-800">{subtitle}</p>
          )}
          {meta && <p className="mt-1.5 text-xs text-neutral-600">{meta}</p>}
        </div>
        <Divider />
        <div className="space-y-2.5 text-sm font-medium">
          {items.map((item) => (
            <div key={item.key} className="flex justify-between gap-3">
              <span className="min-w-0">
                <span className="block break-words">{item.name}</span>
                {item.detail && (
                  <span className="block text-xs font-normal text-neutral-600">{item.detail}</span>
                )}
              </span>
              <span className="shrink-0 tabular-nums">{item.price}</span>
            </div>
          ))}
        </div>
        <Divider />
        <dl className="space-y-1.5 text-sm">
          {totals.map(({ label, value, isStrong }) => (
            <div
              key={label}
              className={cn(
                'flex justify-between gap-3',
                isStrong ? 'pt-2 text-lg font-bold' : 'text-neutral-700',
              )}
            >
              <dt>{label}</dt>
              <dd className="tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {footer && (
          <p className="mt-5 text-center text-xs leading-snug text-neutral-600">{footer}</p>
        )}
        <TornEdge side="bottom" />
      </div>
    </div>
  );
}

function Divider() {
  return <div className="my-4 border-t border-dashed border-neutral-400" />;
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
