import type { CSSProperties } from 'react';

const ROWS = 3;
const PIPES_PER_ROW = 18;

export function PipeYard({ className = '' }: { className?: string }) {
  return (
    <div className={`pipe-yard pointer-events-none ${className}`} aria-hidden="true">
      {Array.from({ length: ROWS }, (_, row) => (
        <div key={row} className="pipe-row" style={{ '--row': row } as CSSProperties}>
          {Array.from({ length: PIPES_PER_ROW }, (_, column) => (
            <div
              key={column}
              className="pipe"
              style={{ '--turn': `${(row * 47 + column * 31) % 90}deg` } as CSSProperties}
            >
              {(row * 5 + column * 3) % 4 === 1 && <div className="pipe pipe-small" />}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
