import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { listUsers } from '../data/accounts';
import { getMeta, setMeta } from '../data/db';
import { setTheme, useTheme } from '../theme';
import './before.css';
import { fillWithSampleData } from './startDemo';

const LOOKS = ['Before', 'After'] as const;
const MODES = ['Light', 'Dark'] as const;
type Look = (typeof LOOKS)[number];

interface ChoiceProps<T extends string> {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}

function Choice<T extends string>({ label, options, value, onChange }: ChoiceProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full bg-[#fff]/15 p-0.5">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          className={`cursor-pointer rounded-full px-3.5 py-1.5 ${option === value ? 'bg-[#fff] font-semibold text-[#111]' : 'text-[#fff]/85'}`}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export function DemoBar() {
  const theme = useTheme();
  const [look, setLook] = useState<Look>('After');
  const chooseLook = (next: Look) => {
    document.documentElement.setAttribute('data-look', next.toLowerCase());
    setLook(next);
  };
  const data = useLiveQuery(async () => {
    const [users, current] = await Promise.all([listUsers(), getMeta('session')]);
    return { users, current };
  });
  return (
    <aside
      aria-label="Demo"
      className="paper sticky top-0 z-50 flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 bg-neutral-950 px-3 py-2 text-xs text-[#fff]"
    >
      <Choice label="Design" options={LOOKS} value={look} onChange={chooseLook} />
      <Choice
        label="Mode"
        options={MODES}
        value={theme === 'dark' ? 'Dark' : 'Light'}
        onChange={(mode) => setTheme(mode === 'Dark' ? 'dark' : 'light')}
      />
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2">
          <span className="max-md:sr-only">View as</span>
          <select
            className="cursor-pointer rounded-full border border-white/30 bg-[#0a0a0a] px-3 py-1.5"
            value={data?.current ?? ''}
            onChange={(event) => void setMeta('session', event.target.value)}
          >
            {data && !data.current && <option value="">Signed out</option>}
            {data?.users.map((user) => (
              <option key={user.key} value={user.key}>
                {user.username}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="cursor-pointer rounded-full border border-white/30 px-3 py-1.5"
          onClick={() => void fillWithSampleData()}
        >
          Reset data
        </button>
      </div>
    </aside>
  );
}
