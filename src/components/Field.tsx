import type { ComponentPropsWithoutRef } from 'react';
import { DATE_HELP } from './TypedDateInput';
import { DateFieldInput } from './opensource-ui/date-field-input';
import { PasswordFieldInput } from './opensource-ui/password-field-input';
import { TextFieldInput } from './opensource-ui/text-field-input';

type FieldProps = Omit<ComponentPropsWithoutRef<'input'>, 'value' | 'defaultValue'> & {
  label: string;
  error?: string | undefined;
  value?: string;
};

export function Field({ label, error, type = 'text', ...input }: FieldProps) {
  const shared = {
    label,
    error: Boolean(error),
    containerClassName: 'max-w-none',
  };
  if (type === 'date') {
    const { name, value, required, onChange, disabled } = input;
    return (
      <DateFieldInput
        {...shared}
        errorMessage={error ?? DATE_HELP}
        placeholder="dd.mm.yyyy"
        {...(name !== undefined && { name })}
        {...(value !== undefined && { value })}
        {...(required !== undefined && { required })}
        {...(disabled !== undefined && { disabled })}
        {...(onChange && { onChange })}
      />
    );
  }
  if (type === 'password') {
    return (
      <PasswordFieldInput
        {...shared}
        errorMessage={error ?? 'Enter a password.'}
        autoComplete="off"
        {...input}
      />
    );
  }
  return (
    <TextFieldInput
      {...shared}
      type={type}
      errorMessage={error ?? (type === 'number' ? 'Enter a valid number.' : 'Fill in this field.')}
      autoComplete="off"
      {...input}
    />
  );
}
