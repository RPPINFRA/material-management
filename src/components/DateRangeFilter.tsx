import { useEffect, useRef, useState } from 'react';
import { formatDate } from '../lib/format';
import { CalendarIcon } from './icons';
import { DateRangePickerCard } from './opensource-ui/date-range-picker-card';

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
  const [isOpen, setIsOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    const { signal } = controller;
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (!boxRef.current?.contains(event.target as Node)) setIsOpen(false);
      },
      { signal },
    );
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') setIsOpen(false);
      },
      { signal },
    );
    return () => controller.abort();
  }, [isOpen]);

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        className="btn h-11 rounded-[12px] bg-field tabular-nums hover:bg-field-hover"
        aria-expanded={isOpen}
        aria-label={`Received date: ${describe(from, to)}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <CalendarIcon />
        {describe(from, to)}
      </button>
      {isOpen && (
        <div className="absolute top-full z-40 mt-2 rounded-3xl bg-white shadow-[0_24px_60px_-20px_rgba(24,24,27,0.35)] max-md:left-0 md:right-0">
          <DateRangePickerCard
            weekStartsOn={1}
            startDate={toDate(from)}
            endDate={toDate(to)}
            onChange={(start, end) => onChange(toText(start), toText(end))}
          />
          {(from || to) && (
            <div className="px-5 pb-4">
              <button type="button" className="btn w-full" onClick={() => onChange('', '')}>
                Any date
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
