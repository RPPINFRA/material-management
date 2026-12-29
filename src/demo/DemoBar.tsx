import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { listUsers } from '../data/accounts';
import { getMeta, setMeta } from '../data/db';
import './fonts.css';
import { fillWithSampleData } from './startDemo';

const FONTS = ['Google Sans Flex', 'Plus Jakarta Sans', 'Inter'] as const;

export function DemoBar() {
  const [font, setFont] = useState<string>(FONTS[0]);
  const data = useLiveQuery(async () => {
    const [users, current] = await Promise.all([listUsers(), getMeta('session')]);
    return { users, current };
  });
  useEffect(() => {
    document.documentElement.setAttribute('data-font', font);
  }, [font]);

  return (
    <aside
      aria-label="Demo"
      className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 bg-neutral-950 px-3 py-2 text-xs text-white"
    >
      <div role="group" aria-label="Font" className="flex rounded-full bg-white/12 p-0.5">
        {FONTS.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={font === name}
            data-font={name}
            className={`font-choice cursor-pointer rounded-full px-3 py-1.5 whitespace-nowrap ${font === name ? 'bg-white font-medium text-neutral-950' : 'text-white/85 hover:text-white'}`}
            onClick={() => setFont(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2">
          <span className="max-md:sr-only">View as</span>
          <select
            className="cursor-pointer rounded-full border border-white/30 bg-neutral-950 px-3 py-1.5"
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
