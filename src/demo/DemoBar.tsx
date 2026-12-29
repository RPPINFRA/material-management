import { useLiveQuery } from 'dexie-react-hooks';
import { listUsers } from '../data/accounts';
import { getMeta, setMeta } from '../data/db';
import { fillWithSampleData } from './startDemo';

/** Marks the demo and switches between its logins without a password. */
export function DemoBar() {
  const data = useLiveQuery(async () => {
    const [users, current] = await Promise.all([listUsers(), getMeta('session')]);
    return { users, current };
  });
  return (
    <aside
      aria-label="Demo"
      className="edge sticky bottom-0 z-20 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line bg-note py-2"
    >
      <p>
        <b>Demo</b> with invented data
      </p>
      <label className="flex items-center gap-2">
        See it as
        <select
          className="input mt-0 w-auto"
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
      <button type="button" className="btn" onClick={() => void fillWithSampleData()}>
        Start again
      </button>
    </aside>
  );
}
