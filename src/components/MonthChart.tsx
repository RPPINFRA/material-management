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

/** Round steps for the axis, so that three or four of them reach `max`. */
function axisTicks(max: number): number[] {
  const rough = Math.max(max, 100) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough)!;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step);
}

/** Value received and issued in each month. The same numbers are in the table below it. */
export function MonthChart({ months }: { months: Month[] }) {
  const ticks = axisTicks(Math.max(...months.flatMap((m) => [m.received, m.issued])));
  const top = ticks.at(-1) || 1;
  return (
    <div className="grid gap-3">
      <ul className="flex gap-5 text-sm">
        {SERIES.map(({ key, label, color }) => (
          <li key={key} className="flex items-center gap-2">
            <span className={`size-3 rounded-xs ${color}`} />
            {label}
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-[auto_1fr] gap-x-2.5" role="group" aria-label="Value by month">
        <div className="relative h-56 w-15 text-right text-xs text-soft">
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
              className="absolute inset-x-0 border-t border-line"
              style={{ bottom: `${(tick / top) * 100}%` }}
            />
          ))}
          <div className="absolute inset-0 flex">
            {months.map((month, index) => (
              <div
                key={month.month}
                tabIndex={0}
                role="img"
                aria-label={`${formatMonth(month.month)}: received ₹${formatPaise(month.received)}, issued ₹${formatPaise(month.issued)}`}
                className="group relative flex flex-1 items-end justify-center gap-0.5 rounded-sm hover:bg-band focus-visible:bg-band"
              >
                {SERIES.map(({ key, color }) => (
                  <span
                    key={key}
                    className={`w-2/5 max-w-6 rounded-t-sm ${color}`}
                    // A month with more returned than issued is below zero. It has no bar.
                    style={{ height: `${Math.max(0, month[key] / top) * 100}%` }}
                  />
                ))}
                <span
                  className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden w-max rounded-md border border-line bg-paper px-3 py-2 text-left text-sm shadow-lg group-hover:block group-focus-visible:block ${index < months.length / 2 ? 'left-0' : 'right-0'}`}
                >
                  <span className="block text-soft">{formatMonth(month.month)}</span>
                  {SERIES.map(({ key, label, color }) => (
                    <span key={key} className="flex items-center gap-2">
                      <span className={`h-0.5 w-3.5 ${color}`} />
                      <b>₹{formatPaise(month[key])}</b> {label}
                    </span>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="col-start-2 flex pt-1.5 text-center text-xs text-soft" aria-hidden="true">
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
        <summary className="cursor-pointer font-semibold text-link">Show as a table</summary>
        <div className="table-box mt-2">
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
