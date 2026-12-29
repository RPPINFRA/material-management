import { useLiveQuery } from 'dexie-react-hooks';
import { listUsers } from '../data/accounts';
import { getMeta, setMeta } from '../data/db';
import { setTheme, useTheme } from '../theme';
import { forgetTour } from '../tour/progress';
import { fillWithSampleData } from './startDemo';

const MODES = ['Light', 'Dark'] as const;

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
  const data = useLiveQuery(async () => {
    const [users, current] = await Promise.all([listUsers(), getMeta('session')]);
    return { users, current };
  });
  return (
    <aside
      aria-label="Demo"
      className="paper sticky top-0 z-50 flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 bg-neutral-950 px-3 py-2 text-xs text-[#fff]"
    >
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
                {user.username === 'Ravi' ? 'Ravi, a new user' : user.username}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="cursor-pointer rounded-full border border-white/30 px-3 py-1.5"
          onClick={() => {
            forgetTour();
            void fillWithSampleData();
          }}
        >
          Reset data
        </button>
      </div>
    </aside>
  );
}
