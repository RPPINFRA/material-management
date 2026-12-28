import { useLiveQuery } from 'dexie-react-hooks';
import { useState, type ReactNode, type SubmitEvent } from 'react';
import { Link } from 'react-router';
import { Field } from '../components/Field';
import {
  addSite,
  addUser,
  changePassword,
  listSites,
  listUsers,
  removeUser,
} from '../data/accounts';
import { messageOf, UserError } from '../data/errors';
import type { Site, User } from '../data/types';
import { useSession } from '../session';

const ADMINISTRATOR = 'administrator';

export function AccountsPage() {
  const data = useLiveQuery(async () => {
    const [sites, users] = await Promise.all([listSites(), listUsers()]);
    return { sites, users };
  });
  if (!data) return null;
  const { sites, users } = data;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Sites and logins</h1>
        <Link to="/admin">Back to the dashboard</Link>
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <section className="grid gap-4">
          <h2>Sites</h2>
          {sites.length > 0 && <SiteList sites={sites} />}
          <AccountForm
            legend="Add a site"
            action="Add site"
            onSubmit={async (text) => {
              const site = await addSite(text('name'), text('place'));
              return `${site.name} added. Now add a login for it.`;
            }}
          >
            {(errorFor) => (
              <>
                <Field
                  label="Site name"
                  name="name"
                  required
                  maxLength={60}
                  error={errorFor('name')}
                />
                <Field label="Place" name="place" maxLength={200} />
              </>
            )}
          </AccountForm>
        </section>
        <section className="grid gap-4">
          <h2>Logins</h2>
          <UserList users={users} sites={sites} />
          <AccountForm
            legend="Add a login"
            action="Add login"
            onSubmit={async (text) => {
              const siteId = text('siteId');
              await addUser(
                text('username'),
                text('password'),
                siteId === ADMINISTRATOR ? null : siteId,
              );
              return `${text('username').trim()} can now sign in on this device.`;
            }}
          >
            {(errorFor) => (
              <>
                {sites.length === 0 && (
                  <p className="rounded-lg bg-note px-3.5 py-3">
                    Add a site first. You can then choose it here, to make a login for the people
                    who enter its slips.
                  </p>
                )}
                <label className="block text-sm font-semibold">
                  Can open
                  <select className="input" name="siteId" required defaultValue="">
                    <option value="" disabled>
                      Choose…
                    </option>
                    {sites.map((site) => (
                      <option key={site.id} value={site.id}>
                        {site.name}
                      </option>
                    ))}
                    <option value={ADMINISTRATOR}>Everything, as administrator</option>
                  </select>
                </label>
                <Field
                  label="User name"
                  name="username"
                  required
                  maxLength={60}
                  error={errorFor('username')}
                />
                <Field
                  label="Password, at least 8 characters"
                  name="password"
                  type="password"
                  required
                  autoComplete="new-password"
                  error={errorFor('password')}
                />
              </>
            )}
          </AccountForm>
        </section>
      </div>
    </>
  );
}

interface AccountFormProps {
  legend: string;
  action: string;
  /** Returns the message to show when it is done. */
  onSubmit: (text: (name: string) => string) => Promise<string>;
  children: (errorFor: (field: string) => string | undefined) => ReactNode;
}

function AccountForm({ legend, action, onSubmit, children }: AccountFormProps) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string>();
  const [error, setError] = useState<{ message: string; field?: string | undefined }>();

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setDone(undefined);
    setError(undefined);
    try {
      setDone(await onSubmit((name) => data.get(name) as string));
      form.reset();
    } catch (problem) {
      setError({
        message: messageOf(problem, 'This device could not store the change. Try again.'),
        field: problem instanceof UserError ? problem.field : undefined,
      });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={(event) => void submit(event)}>
      <fieldset className="group-box grid gap-3.5" disabled={busy}>
        <legend className="px-1.5 font-bold">{legend}</legend>
        {children((field) => (error?.field === field ? error.message : undefined))}
        {error && !error.field && (
          <p role="alert" className="font-semibold text-bad">
            {error.message}
          </p>
        )}
        <button className="btn btn-main justify-self-start">{action}</button>
        {done && (
          <p role="status" className="font-semibold text-good">
            {done}
          </p>
        )}
      </fieldset>
    </form>
  );
}

function SiteList({ sites }: { sites: Site[] }) {
  return (
    <div className="table-box">
      <table className="table">
        <thead>
          <tr>
            <th>Site</th>
            <th>Place</th>
          </tr>
        </thead>
        <tbody>
          {sites.map((site) => (
            <tr key={site.id}>
              <td>{site.name}</td>
              <td>{site.place}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function UserList({ users, sites }: { users: User[]; sites: Site[] }) {
  const { profile } = useSession();
  const [selected, setSelected] = useState<User>();
  const siteNames = new Map(sites.map((site) => [site.id, site.name]));

  return (
    <>
      <div className="table-box">
        <table className="table">
          <thead>
            <tr>
              <th>User name</th>
              <th>Can open</th>
              <th>Change</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.key}>
                <td>{user.username}</td>
                <td>{user.siteId === null ? 'Everything' : siteNames.get(user.siteId)}</td>
                <td className="py-1!">
                  <button
                    type="button"
                    className="btn"
                    aria-label={`Change ${user.username}`}
                    onClick={() => setSelected(user)}
                  >
                    Change
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && (
        <div className="grid gap-3">
          <AccountForm
            key={selected.key}
            legend={`Change ${selected.username}`}
            action="Save new password"
            onSubmit={async (text) => {
              await changePassword(selected.key, text('password'));
              return `New password saved for ${selected.username}.`;
            }}
          >
            {(errorFor) => (
              <Field
                label="New password, at least 8 characters"
                name="password"
                type="password"
                required
                autoComplete="new-password"
                error={errorFor('password')}
              />
            )}
          </AccountForm>
          {selected.key === profile?.key && (
            <p className="text-soft">
              You are signed in with this login. To remove it, sign in as another administrator.
            </p>
          )}
          <div className="flex flex-wrap gap-2.5">
            {selected.key !== profile?.key && (
              <button
                type="button"
                className="btn border-bad text-bad"
                onClick={() => void removeUser(selected.key).then(() => setSelected(undefined))}
              >
                Remove login {selected.username}
              </button>
            )}
            <button type="button" className="btn" onClick={() => setSelected(undefined)}>
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
