import { Link, Outlet, useLocation } from 'react-router';
import { signOut } from '../data/accounts';
import type { Profile } from '../data/types';
import { setTheme, useTheme } from '../theme';
import { BrandMark, BrandName } from './Brand';
import {
  AddIcon,
  BackupIcon,
  HistoryIcon,
  LoginsIcon,
  OverviewIcon,
  SignOutIcon,
  SlipIcon,
  StockIcon,
  ThemeIcon,
} from './icons';
import { AppDock, type AppDockItem } from './opensource-ui/app-dock';
import { UserMenuDropdown } from './opensource-ui/user-menu-dropdown';

const REPORTS: AppDockItem[] = [
  { id: '/admin', title: 'Overview', icon: <OverviewIcon /> },
  { id: '/admin/stock', title: 'Stock', icon: <StockIcon /> },
  { id: '/admin/slips', title: 'Slips', icon: <SlipIcon /> },
  { id: '/admin/issues', title: 'Issue history', icon: <HistoryIcon /> },
];
const SETTINGS: AppDockItem[] = [
  {
    id: '/admin/accounts',
    title: 'Sites and logins',
    icon: <LoginsIcon />,
    dividerBefore: true,
  },
  { id: '/admin/backup', title: 'Backups', icon: <BackupIcon /> },
];
const SITE_PAGES: AppDockItem[] = [
  { id: '/site', title: 'Slips', icon: <SlipIcon /> },
  { id: '/site/new', title: 'Add received material', icon: <AddIcon /> },
];

export function AppShell({ profile }: { profile: Profile }) {
  const { pathname, search } = useLocation();
  const theme = useTheme();
  const isReport = REPORTS.some(({ id }) => id === pathname);
  const items =
    profile.role === 'site'
      ? SITE_PAGES.map((item) => ({ ...item, href: item.id }))
      : [
          ...REPORTS.map((item) => ({ ...item, href: item.id + (isReport ? search : '') })),
          ...SETTINGS.map((item) => ({ ...item, href: item.id })),
        ];
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-[88rem] items-center justify-between gap-3 px-4 pt-[calc(14px+env(safe-area-inset-top))] md:px-6">
        <Link to="/" className="flex items-center gap-2.5 text-inherit no-underline">
          <BrandMark />
          <BrandName />
        </Link>
        <UserMenuDropdown
          userName={profile.username}
          userEmail={profile.role === 'admin' ? 'Administrator' : profile.site.name}
          align="right"
          items={[
            {
              id: 'theme',
              label: theme === 'dark' ? 'Light mode' : 'Dark mode',
              icon: <ThemeIcon />,
              onClick: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
            },
            {
              id: 'sign-out',
              label: 'Sign out',
              icon: <SignOutIcon />,
              onClick: () => void signOut(),
            },
          ]}
        />
      </header>
      <main className="mx-auto grid max-w-[88rem] grid-cols-[minmax(0,1fr)] gap-5 px-4 pt-7 pb-36 md:px-6 lg:pb-16 lg:pl-[16.5rem]">
        <Outlet />
      </main>
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(14px+env(safe-area-inset-bottom))] z-30 lg:inset-x-auto lg:top-1/2 lg:bottom-auto lg:left-[max(1.5rem,calc((100vw-88rem)/2+1.5rem))] lg:-translate-y-1/2">
        <AppDock dockClassName="pointer-events-auto" items={items} activeId={pathname} />
      </div>
    </div>
  );
}
