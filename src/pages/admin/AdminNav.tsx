import { NavLink, useLocation } from 'react-router';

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

/** The menu of the administrator. The reports share their filters, so those links keep them. */
export function AdminNav() {
  const { pathname, search } = useLocation();
  const onReport = REPORTS.some(([to]) => to === pathname);
  const link = (to: string, label: string, keptSearch: string) => (
    <li key={to}>
      <NavLink
        to={{ pathname: to, search: keptSearch }}
        end
        className="flex min-h-12 items-center border-b-3 border-transparent font-semibold whitespace-nowrap text-ink no-underline hover:border-line aria-[current=page]:border-link aria-[current=page]:text-link"
      >
        {label}
      </NavLink>
    </li>
  );
  return (
    <nav aria-label="Administrator" className="edge overflow-x-auto border-b border-line">
      <ul className="flex gap-x-6">
        {REPORTS.map(([to, label]) => link(to, label, onReport ? search : ''))}
        {SETTINGS.map(([to, label]) => link(to, label, ''))}
      </ul>
    </nav>
  );
}
