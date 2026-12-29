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
      className="edge relative z-40 flex items-center justify-center gap-x-3 sm:gap-x-5 bg-ink py-1.5 text-sm text-canvas"
    >
      <p>Sample data</p>
      <label className="flex items-center gap-2">
        <span className="max-sm:sr-only">View as</span>
        <select
          className="min-w-0 cursor-pointer rounded-full border border-canvas/35 bg-ink px-3 py-1.5"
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
        className="cursor-pointer rounded-full border border-canvas/35 px-3.5 py-1.5"
        onClick={() => void fillWithSampleData()}
      >
        Reset
      </button>
    </aside>
  );
}
