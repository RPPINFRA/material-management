import { useLiveQuery } from 'dexie-react-hooks';
import { useState, type ReactNode, type SubmitEvent } from 'react';
import { Field } from '../../components/Field';
import { SelectFieldInput } from '../../components/opensource-ui/select-field-input';
import { StatusBadge } from '../../components/StatusBadge';
import {
  addSite,
  addUser,
  changePassword,
  listSites,
  listUsers,
  removeUser,
} from '../../data/accounts';
import { messageOf, UserError } from '../../data/errors';
import type { Site, User } from '../../data/types';
import { groupByMainSite, joinSiteName } from '../../lib/siteName';
import { useSession } from '../../session';

const ADMINISTRATOR = 'administrator';
const TOUR_TARGETS: Record<string, string> = { 'Add site': 'add-site', 'Add login': 'add-login' };

export function AccountsPage() {
  const data = useLiveQuery(async () => {
    const [sites, users] = await Promise.all([listSites(), listUsers()]);
    return { sites, users };
  });
  if (!data) return null;
  const { sites, users } = data;

  return (
    <>
      <h1>Sites and logins</h1>
      <div className="grid items-start gap-x-5 gap-y-10 lg:grid-cols-2">
        <section className="grid gap-4">
          <h2>Sites</h2>
          {sites.length > 0 && <SiteList sites={sites} />}
          <AccountForm
            legend="Add a site"
            action="Add site"
            onSubmit={async (text) => {
              const site = await addSite(joinSiteName(text('name'), text('sub')), text('place'));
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
                  list="main-sites"
                  error={errorFor('name')}
                />
                <datalist id="main-sites">
                  {groupByMainSite(sites).map(({ main }) => (
                    <option key={main} value={main} />
                  ))}
                </datalist>
                <Field label="Subsite, if the site has several" name="sub" maxLength={60} />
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
                  <p className="rounded-[12px] bg-amber-50 px-4 py-2.5 text-body text-amber-950">
                    Add a site first. You can then choose it here, to make a login for the people
                    who enter its slips.
                  </p>
                )}
                <SelectFieldInput
                  label="Can open"
                  name="siteId"
                  required
                  placeholder="Choose…"
                  errorMessage={errorFor('siteId') ?? 'Choose what this login can open.'}
                  error={Boolean(errorFor('siteId'))}
                  containerClassName="max-w-none"
                  options={[
                    ...sites.map((site) => ({ value: site.id, label: site.name })),
                    { value: ADMINISTRATOR, label: 'Everything, as administrator' },
                  ]}
                />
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
    <form
      {...(TOUR_TARGETS[action] && { 'data-tour': TOUR_TARGETS[action] })}
      onSubmit={(event) => void submit(event)}
    >
      <fieldset
        className="grid min-w-0 gap-4 rounded-2xl p-5 shadow-[0_0_0_1px_var(--color-neutral-200),0_16px_36px_-24px_rgba(24,24,27,0.2)]"
        disabled={busy}
      >
        <legend className="float-left text-sm font-semibold tracking-tight">{legend}</legend>
        {children((field) => (error?.field === field ? error.message : undefined))}
        {error && !error.field && (
          <p role="alert" className="text-sm font-medium text-red-600">
            {error.message}
          </p>
        )}
        <button className="btn btn-main justify-self-start">{action}</button>
        {done && (
          <p role="status" className="text-sm font-medium text-emerald-700">
            {done}
          </p>
        )}
      </fieldset>
    </form>
  );
}

function SiteList({ sites }: { sites: Site[] }) {
  return (
    <div className="surface overflow-x-auto">
      <table className="table">
        <thead>
          <tr>
            <th>Site</th>
            <th>Place</th>
          </tr>
        </thead>
        <tbody>
          {groupByMainSite(sites).flatMap(({ main, sites: group }) => [
            ...(group.length > 1
              ? [
                  <tr key={main}>
                    <td className="font-semibold">{main}</td>
                    <td className="text-neutral-500">{group.length} subsites</td>
                  </tr>,
                ]
              : []),
            ...group.map(({ site, sub }) => (
              <tr key={site.id}>
                <td className={group.length > 1 ? 'pl-7!' : 'font-semibold'}>
                  {group.length > 1 ? sub || 'Main site' : site.name}
                </td>
                <td>{site.place}</td>
              </tr>
            )),
          ])}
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
      <div className="surface overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>User name</th>
              <th>Type</th>
              <th>Can open</th>
              <th>
                <span className="sr-only">Change</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.key}>
                <td className="font-medium">{user.username}</td>
                <td>
                  <StatusBadge>{user.siteId === null ? 'Administrator' : 'Site login'}</StatusBadge>
                </td>
                <td>{user.siteId === null ? 'Everything' : siteNames.get(user.siteId)}</td>
                <td className="py-1.5! text-right">
                  <button
                    type="button"
                    className="btn h-8 px-3 text-xs"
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
            <p className="text-sm text-neutral-500">
              You are signed in with this login. To remove it, sign in as another administrator.
            </p>
          )}
          <div className="flex flex-wrap gap-2.5">
            {selected.key !== profile?.key && (
              <button
                type="button"
                className="btn bg-red-50 text-red-600 hover:bg-red-50"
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
