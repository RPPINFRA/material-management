import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { listUsers } from '../data/accounts';
import { getMeta, setMeta } from '../data/db';
import { setTheme, useTheme } from '../theme';
import './backgrounds.css';
import { fillWithSampleData } from './startDemo';

const BACKGROUNDS = [
  ['slate-solid', '1. Light slate, solid', '#f1f5f9'],
  ['slate-gradient', '1. Light slate, gradient', 'linear-gradient(#f8fafc, #e2e8f0)'],
  ['glow', '2. Blue and mint glow', 'linear-gradient(120deg, #dbeafe, #f8fafc 50%, #d1fae5)'],
  ['sand-solid', '3. Warm sand, solid', '#f7f6f2'],
  ['sand-gradient', '3. Warm sand, gradient', 'linear-gradient(#faf9f6, #e6e1d6)'],
  ['dark', '4. Dark slate', 'linear-gradient(135deg, #0f172a, #334155)'],
  ['pearl', '5. Frosted Pearl', '#f4f6fa'],
] as const;

export function DemoBar() {
  const theme = useTheme();
  const [light, setLight] = useState<string>('pearl');
  const current = theme === 'dark' ? 'dark' : light;

  const choose = (id: string) => {
    if (id === 'dark') {
      setTheme('dark');
      return;
    }
    document.documentElement.setAttribute('data-background', id);
    setLight(id);
    setTheme('light');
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
      <div
        role="group"
        aria-label="Background"
        className="flex flex-wrap items-center justify-center gap-1.5"
      >
        {BACKGROUNDS.map(([id, name, look]) => (
          <button
            key={id}
            type="button"
            title={name}
            aria-label={name}
            aria-pressed={current === id}
            className={`size-7 cursor-pointer rounded-full border-2 text-[11px] font-semibold ${id === 'dark' ? 'text-[#fff]' : 'text-[#334155]'} ${current === id ? 'border-[#1fa8ea]' : 'border-white/25'}`}
            style={{ background: look }}
            onClick={() => choose(id)}
          >
            {name[0]}
          </button>
        ))}
        <span className="ml-1.5 font-medium md:min-w-40">
          {BACKGROUNDS.find(([id]) => id === current)?.[1]}
        </span>
      </div>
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
