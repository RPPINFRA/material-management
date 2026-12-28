import { useId, type InputHTMLAttributes } from 'react';

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string | undefined;
};

/** A labelled input with an optional error below it. */
export function Field({ label, error, ...input }: FieldProps) {
  const errorId = useId();
  return (
    <div>
      <label className="block text-sm font-semibold">
        {label}
        <input
          className="input"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          {...input}
        />
      </label>
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-sm font-semibold text-bad">
          {error}
        </p>
      )}
    </div>
  );
}
