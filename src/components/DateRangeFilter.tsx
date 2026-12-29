import { describeDates } from '../lib/format';
import { useRef, useState, type FocusEvent } from 'react';
import { CalendarIcon } from './icons';
import { DateRangePickerCard } from './opensource-ui/date-range-picker-card';
import { DropletPopover } from './opensource-ui/droplet-popover';
import { TypedDateInput } from './TypedDateInput';

interface DateRangeFilterProps {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}

const LABEL = 'grid gap-1 text-xs font-medium text-neutral-600';
const INPUT =
  'h-10 w-full min-w-0 rounded-[11px] bg-neutral-100 px-3 text-sm text-neutral-900 tabular-nums outline-none placeholder:text-neutral-400 focus-visible:ring-2 focus-visible:ring-neutral-900/20 user-invalid:ring-2 user-invalid:ring-red-500';

const toDate = (text: string) => (text ? new Date(`${text}T00:00:00`) : null);
const toText = (date: Date | null) =>
  date
    ? [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
      ].join('-')
    : '';

export function DateRangeFilter({ from, to, onChange }: DateRangeFilterProps) {
  const text = describeDates(from, to);
  const [typedMonth, setTypedMonth] = useState('');
  const fromRef = useRef<HTMLInputElement>(null);
  const toRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<{ from: string; to: string }>();
  const shown = draft ?? { from, to };
  const type = (changes: { from: string } | { to: string }) => {
    const next = { ...shown, ...changes };
    const [typed] = Object.values(changes);
    if (typed) setTypedMonth(typed.slice(0, 7));
    setDraft(next);
    onChange(next.from, next.to);
  };
  const finishTyping = (event: FocusEvent<HTMLElement>) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    if (shown.from && shown.to && shown.from > shown.to) onChange(shown.to, shown.from);
    setDraft(undefined);
  };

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
      <div className="grid grid-cols-2 gap-2.5 px-4 pt-4" onBlur={finishTyping}>
        <label className={LABEL}>
          From
          <TypedDateInput
            className={INPUT}
            placeholder="dd.mm.yyyy"
            inputRef={fromRef}
            value={shown.from}
            onValueChange={(date) => type({ from: date })}
          />
        </label>
        <label className={LABEL}>
          To
          <TypedDateInput
            className={INPUT}
            placeholder="dd.mm.yyyy"
            inputRef={toRef}
            value={shown.to}
            onValueChange={(date) => type({ to: date })}
          />
        </label>
      </div>
      <DateRangePickerCard
        key={typedMonth}
        {...(typedMonth && {
          defaultYear: Number(typedMonth.slice(0, 4)),
          defaultMonth: Number(typedMonth.slice(5)) - 1,
        })}
        className="max-w-none bg-transparent shadow-none"
        weekStartsOn={1}
        startDate={toDate(from)}
        endDate={toDate(to)}
        onChange={(start, end) => {
          setDraft(undefined);
          onChange(toText(start), toText(end));
        }}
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
