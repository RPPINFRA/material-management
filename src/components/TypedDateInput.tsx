import { useEffect, useState, type ComponentPropsWithoutRef, type RefObject } from 'react';
import { formatDate } from '../lib/format';
import { parseTypedDate } from '../lib/typedDate';

export const DATE_HELP = 'Type a date like 29.12.2026.';

interface TypedDateInputProps extends Omit<
  ComponentPropsWithoutRef<'input'>,
  'value' | 'defaultValue' | 'onChange' | 'type'
> {
  value: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onValueChange: (date: string) => void;
}

export function TypedDateInput({
  value,
  inputRef,
  onValueChange,
  onBlur,
  ...input
}: TypedDateInputProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const read = typed === null ? null : parseTypedDate(typed);
  const isTyping = typed !== null && (read ?? '') === value;
  const isWrong = isTyping && typed.trim() !== '' && read === null;

  useEffect(() => {
    inputRef.current?.setCustomValidity(isWrong ? DATE_HELP : '');
  }, [inputRef, isWrong]);

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      {...input}
      value={isTyping ? typed : value && formatDate(value)}
      onChange={(event) => {
        setTyped(event.target.value);
        onValueChange(parseTypedDate(event.target.value) ?? '');
      }}
      onBlur={(event) => {
        if (read) setTyped(null);
        onBlur?.(event);
      }}
    />
  );
}
