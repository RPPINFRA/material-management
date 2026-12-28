const RADIUS = 75;
const ROWS = 4;
const PIPES_PER_ROW = 13;
/** Pipes in the next row rest in the gaps of the row below. */
const ROW_HEIGHT = RADIUS * Math.sqrt(3);
const HEIGHT = 2 * RADIUS + (ROWS - 1) * ROW_HEIGHT;

function PipeEnd({ radius, turn }: { radius: number; turn: number }) {
  return (
    <>
      <circle r={radius - 1} fill="url(#pipe-wall)" />
      <g transform={`rotate(${turn})`}>
        <circle
          className="yard-band"
          r={radius - 3.5}
          fill="none"
          stroke="#5fa0ff"
          strokeWidth="5"
          pathLength="100"
          strokeDasharray="5 20"
        />
      </g>
      <circle r={radius * 0.82} fill="url(#pipe-bore)" />
    </>
  );
}

/** A stack of pipes seen from the end. */
export function PipeYard({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${2 * RADIUS * PIPES_PER_ROW} ${HEIGHT}`}
      preserveAspectRatio="xMinYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="pipe-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#464a52" />
          <stop offset="0.35" stopColor="#1b1c1f" />
          <stop offset="1" stopColor="#060708" />
        </linearGradient>
        <linearGradient id="pipe-bore" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#031a44" />
          <stop offset="1" stopColor="#0a469f" />
        </linearGradient>
      </defs>
      {Array.from({ length: ROWS }, (_, row) => (
        <g key={row} className="yard-row" style={{ '--row': row } as React.CSSProperties}>
          {Array.from({ length: PIPES_PER_ROW }, (_, column) => {
            const x = RADIUS + row * RADIUS + column * 2 * RADIUS;
            const y = HEIGHT - RADIUS - row * ROW_HEIGHT;
            const turn = (row * 47 + column * 31) % 90;
            const holdsSmallPipe = (row * 5 + column * 3) % 4 === 1;
            return (
              <g key={column} transform={`translate(${x} ${y})`}>
                <PipeEnd radius={RADIUS} turn={turn} />
                {holdsSmallPipe && (
                  <g transform={`translate(0 ${RADIUS * 0.82 - 36})`}>
                    <PipeEnd radius={36} turn={turn + 40} />
                  </g>
                )}
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
