import { useLiveQuery } from 'dexie-react-hooks';
import { listUsers } from '../data/accounts';
import { getMeta, setMeta } from '../data/db';
import { fillWithSampleData } from './startDemo';

export function DemoBar() {
  const data = useLiveQuery(async () => {
    const [users, current] = await Promise.all([listUsers(), getMeta('session')]);
    return { users, current };
  });
  return (
    <aside
      aria-label="Demo"
      className="paper sticky top-0 z-50 flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 bg-neutral-950 px-3 py-2 text-xs text-[#fff]"
    >
      <span>Sample data</span>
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
