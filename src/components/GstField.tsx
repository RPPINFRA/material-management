import { useState } from 'react';
import { GST_RATES } from '../pages/slipForm';
import { Field } from './Field';
import { SelectFieldInput } from './opensource-ui/select-field-input';

const CUSTOM = 'custom';
const OPTIONS = [
  ...GST_RATES.map((rate) => ({ value: rate, label: `${rate}%` })),
  { value: CUSTOM, label: 'Custom' },
];

interface GstFieldProps {
  name: string;
  value: string;
  error: string | undefined;
  onValueChange: (value: string) => void;
}

export function GstField({ name, value, error, onValueChange }: GstFieldProps) {
  const [isCustom, setIsCustom] = useState(!GST_RATES.includes(value));
  return (
    <>
      <SelectFieldInput
        label="GST"
        required
        containerClassName="max-w-none"
        options={OPTIONS}
        value={isCustom ? CUSTOM : value}
        onValueChange={(next) => {
          setIsCustom(next === CUSTOM);
          onValueChange(next === CUSTOM ? '' : next);
        }}
      />
      {isCustom && (
        <Field
          label="Custom GST %"
          type="number"
          inputMode="decimal"
          step="0.001"
          min="0"
          max="100"
          required
          autoFocus={value === ''}
          name={name}
          value={value}
          error={error}
          onChange={(event) => onValueChange(event.target.value)}
        />
      )}
    </>
  );
}
