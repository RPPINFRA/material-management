import { motion } from 'motion/react';
import { useId } from 'react';
import { cn } from './cn';

interface SegmentTabsProps<T extends string> {
  label: string;
  options: { value: T; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentTabs<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentTabsProps<T>) {
  const id = useId();
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex w-fit max-w-full items-center gap-0.5 overflow-x-auto rounded-[10px] bg-neutral-100/80 p-1 [scrollbar-width:none]"
    >
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[7px] px-3 text-xs transition-colors',
              isActive ? 'font-medium text-neutral-950' : 'text-neutral-600 hover:text-neutral-900',
            )}
          >
            {isActive && (
              <motion.span
                layoutId={id}
                transition={{ type: 'spring', stiffness: 520, damping: 40 }}
                className="absolute inset-0 rounded-[7px] bg-white shadow-xs"
              />
            )}
            <span className="relative">{option.value}</span>
            {option.count !== undefined && (
              <span className="relative figures text-fine text-neutral-500">{option.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
