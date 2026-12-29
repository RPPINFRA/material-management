import { formatDate } from '../lib/format';
import { CalendarIcon } from './icons';
import { DateRangePickerCard } from './opensource-ui/date-range-picker-card';
import { DropletPopover } from './opensource-ui/droplet-popover';

interface DateRangeFilterProps {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}

const toDate = (text: string) => (text ? new Date(`${text}T00:00:00`) : null);
const toText = (date: Date | null) =>
  date
    ? [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
      ].join('-')
    : '';

function describe(from: string, to: string): string {
  if (from && to)
    return from === to ? formatDate(from) : `${formatDate(from)} to ${formatDate(to)}`;
  if (from) return `From ${formatDate(from)}`;
  return to ? `Until ${formatDate(to)}` : 'Any date';
}

export function DateRangeFilter({ from, to, onChange }: DateRangeFilterProps) {
  const text = describe(from, to);
  return (
    <DropletPopover
      label={`Received date: ${text}`}
      width={320}
      trigger={
        <>
          <CalendarIcon />
          <span className="tabular-nums">{text}</span>
        </>
      }
    >
      <DateRangePickerCard
        className="max-w-none bg-transparent shadow-none"
        weekStartsOn={1}
        startDate={toDate(from)}
        endDate={toDate(to)}
        onChange={(start, end) => onChange(toText(start), toText(end))}
      />
      {(from || to) && (
        <div className="px-4 pb-4">
          <button type="button" className="btn w-full" onClick={() => onChange('', '')}>
            Any date
          </button>
        </div>
      )}
    </DropletPopover>
  );
}
