import { formatMonth, formatPaise, formatShortPaise } from '../lib/format';

interface Month {
  month: string;
  received: number;
  issued: number;
}

const SERIES = [
  { key: 'received', label: 'Received', color: 'bg-received' },
  { key: 'issued', label: 'Issued', color: 'bg-issued' },
] as const;

function axisTicks(max: number): number[] {
  const rough = Math.max(max, 100) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough)!;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step);
}

export function MonthChart({ months }: { months: Month[] }) {
  const ticks = axisTicks(Math.max(...months.flatMap((m) => [m.received, m.issued])));
  const top = ticks.at(-1) || 1;
  return (
    <div className="grid gap-3">
      <ul className="flex gap-5 text-xs text-neutral-600">
        {SERIES.map(({ key, label, color }) => (
          <li key={key} className="flex items-center gap-2">
            <span className={`size-2.5 rounded-full ${color}`} />
            {label}
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-[auto_1fr] gap-x-2.5" role="group" aria-label="Value by month">
        <div className="relative h-56 w-14 font-mono text-[11px]! text-right text-xs text-neutral-500">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2 whitespace-nowrap"
              style={{ bottom: `${(tick / top) * 100}%` }}
            >
              {formatShortPaise(tick)}
            </span>
          ))}
        </div>
        <div className="relative h-56">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute inset-x-0 border-t border-neutral-100"
              style={{ bottom: `${(tick / top) * 100}%` }}
            />
          ))}
          <div className="group/plot absolute inset-0 flex">
            {months.map((month, index) => (
              <div
                key={month.month}
                tabIndex={0}
                role="img"
                aria-label={`${formatMonth(month.month)}: received ₹${formatPaise(month.received)}, issued ₹${formatPaise(month.issued)}`}
                className="group relative flex flex-1 items-end justify-center gap-0.5 rounded-lg hover:bg-neutral-50 focus-visible:bg-neutral-50"
              >
                {SERIES.map(({ key, color }) => (
                  <span
                    key={key}
                    className={`w-[30%] max-w-4 rounded-t-md transition-opacity group-hover/plot:opacity-35 group-hover:opacity-100! ${color}`}
                    style={{ height: `${Math.max(0, month[key] / top) * 100}%` }}
                  />
                ))}
                <span
                  className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden w-max rounded-[10px] bg-neutral-950 px-3.5 py-2.5 text-left text-xs text-white shadow-lg group-hover:block group-focus-visible:block ${index < months.length / 2 ? 'left-0' : 'right-0'}`}
                >
                  <span className="block text-neutral-400">{formatMonth(month.month)}</span>
                  {SERIES.map(({ key, label, color }) => (
                    <span key={key} className="flex items-center gap-2">
                      <span className={`h-0.5 w-3.5 ${color}`} />
                      <b className="font-mono font-medium">₹{formatPaise(month[key])}</b> {label}
                    </span>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div
          className="col-start-2 flex pt-1.5 text-center text-xs text-neutral-500"
          aria-hidden="true"
        >
          {months.map(({ month }, index) => {
            const [name, year] = formatMonth(month).split(' ');
            return (
              <span key={month} className="flex-1">
                {name}
                {(index === 0 || month.endsWith('-01')) && <span className="block">{year}</span>}
              </span>
            );
          })}
        </div>
      </div>
      <details>
        <summary className="cursor-pointer text-xs font-medium text-neutral-600">
          Show as a table
        </summary>
        <div className="mt-3 overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Month</th>
                <th className="num">Received ₹</th>
                <th className="num">Issued ₹</th>
              </tr>
            </thead>
            <tbody>
              {months.map((month) => (
                <tr key={month.month}>
                  <td>{formatMonth(month.month)}</td>
                  <td className="num">{formatPaise(month.received)}</td>
                  <td className="num">{formatPaise(month.issued)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
