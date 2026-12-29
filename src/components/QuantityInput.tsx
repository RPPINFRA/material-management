import { useId, useState } from 'react';
import { messageOf } from '../data/errors';

interface QuantityInputProps {
  label: string;
  value: number | undefined;
  max?: number;
  placeholder?: string;
  onSave: (quantity: number | undefined, expected: number | undefined) => Promise<void>;
}

export function QuantityInput({ label, value, max, placeholder, onSave }: QuantityInputProps) {
  const errorId = useId();
  const [edit, setEdit] = useState<{ text: string; expected: number | undefined }>();
  const [error, setError] = useState<string>();

  async function save() {
    if (!edit) return;
    const quantity = edit.text === '' ? undefined : Number(edit.text);
    try {
      if (quantity !== edit.expected) await onSave(quantity, edit.expected);
      setError(undefined);
    } catch (problem) {
      setError(messageOf(problem, 'This device could not store the change. Free some space.'));
    }
    setEdit(undefined);
  }

  return (
    <>
      <input
        className="-mb-1.5 h-9 w-full max-w-28 rounded-[10px] bg-field px-3 figures text-body outline-none hover:bg-field-hover focus:bg-white focus:shadow-[0_0_0_1.5px_var(--color-neutral-900)] aria-invalid:bg-red-50"
        type="number"
        inputMode="decimal"
        min="0"
        max={max}
        step="0.001"
        placeholder={placeholder}
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        value={edit?.text ?? value ?? ''}
        onChange={(event) => {
          setEdit({ text: event.target.value, expected: edit ? edit.expected : value });
          setError(undefined);
        }}
        onBlur={() => void save()}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
          if (event.key === 'Escape') setEdit(undefined);
        }}
      />
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-3 max-w-44 text-xs font-medium whitespace-normal text-red-600"
        >
          {error}
        </p>
      )}
    </>
  );
}
