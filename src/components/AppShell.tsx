import { NavLink, Outlet, useLocation } from 'react-router';
import { signOut } from '../data/accounts';
import type { Profile } from '../data/types';
import { BrandMark } from './Brand';
import { ParticleField } from './ParticleField';

const REPORTS = [
  ['/admin', 'Overview'],
  ['/admin/stock', 'Stock'],
  ['/admin/slips', 'Slips'],
  ['/admin/issues', 'Issue history'],
] as const;
const SETTINGS = [
  ['/admin/accounts', 'Sites and logins'],
  ['/admin/backup', 'Backups'],
] as const;

export function AppShell({ profile }: { profile: Profile }) {
  return (
    <div className="relative isolate min-h-dvh">
      <div className="glow fixed inset-0 -z-20" />
      <ParticleField
        clearing="left"
        className="absolute inset-x-0 top-0 -z-10 h-140 w-full mask-b-from-40%"
      />
      <div className="edge sticky top-0 z-30 pt-[calc(12px+env(safe-area-inset-top))]">
        <header className="glass glass-strong mx-auto grid max-w-[92rem] grid-cols-[1fr_auto] items-center gap-x-6 rounded-[1.9rem] py-2 pr-2 pl-5 xl:grid-cols-[1fr_auto_1fr]">
          <span className="flex items-center gap-2.5 font-medium tracking-[-0.01em]">
            <BrandMark />
            Material Received List
          </span>
          {profile.role === 'admin' && <AdminNav />}
          <div className="col-start-2 row-start-1 flex items-center justify-end gap-4 xl:col-start-3">
            <span className="hidden text-sm text-soft sm:inline">{profile.username}</span>
            <button type="button" className="btn" onClick={() => void signOut()}>
              Sign out
            </button>
          </div>
        </header>
      </div>
      <main className="edge mx-auto grid max-w-[98rem] gap-6 pt-12 pb-24 sm:pt-20">
        <Outlet />
      </main>
    </div>
  );
}

function AdminNav() {
  const { pathname, search } = useLocation();
  const onReport = REPORTS.some(([to]) => to === pathname);
  const link = (to: string, label: string, keptSearch: string) => (
    <li key={to}>
      <NavLink
        to={{ pathname: to, search: keptSearch }}
        end
        className="flex min-h-10 items-center rounded-full px-4 whitespace-nowrap text-soft no-underline transition-colors hover:text-ink aria-[current=page]:bg-ink aria-[current=page]:text-canvas"
      >
        {label}
      </NavLink>
    </li>
  );
  return (
    <nav
      aria-label="Administrator"
      className="col-span-2 -ml-3 overflow-x-auto [scrollbar-width:none] max-xl:mt-1.5 xl:col-span-1 xl:col-start-2 xl:row-start-1 xl:ml-0"
    >
      <ul className="flex gap-0.5">
        {REPORTS.map(([to, label]) => link(to, label, onReport ? search : ''))}
        {SETTINGS.map(([to, label]) => link(to, label, ''))}
      </ul>
    </nav>
  );
}
