import type { ReactNode } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { signOut } from '../data/accounts';
import type { Profile } from '../data/types';
import { setTheme, useTheme } from '../theme';
import { requestTour } from '../tour/progress';
import { useIsWide } from '../useIsWide';
import { AutoBackup } from './AutoBackup';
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
  TourIcon,
} from './icons';
import { AppDock } from './opensource-ui/app-dock';
import { MacDock } from './opensource-ui/mac-dock';
import { UserMenuDropdown } from './opensource-ui/user-menu-dropdown';
import { Spotlight } from './Spotlight';

interface DockPage {
  id: string;
  title: string;
  icon: ReactNode;
  dividerBefore?: boolean;
}

const REPORTS: DockPage[] = [
  { id: '/admin', title: 'Overview', icon: <OverviewIcon /> },
  { id: '/admin/stock', title: 'Stock', icon: <StockIcon /> },
  { id: '/admin/slips', title: 'Slips', icon: <SlipIcon /> },
  { id: '/admin/issues', title: 'History', icon: <HistoryIcon /> },
];
const SETTINGS: DockPage[] = [
  {
    id: '/admin/accounts',
    title: 'Sites and logins',
    icon: <LoginsIcon />,
    dividerBefore: true,
  },
  { id: '/admin/backup', title: 'Backups', icon: <BackupIcon /> },
];
const SITE_PAGES: DockPage[] = [
  { id: '/site', title: 'Slips', icon: <SlipIcon /> },
  { id: '/site/new', title: 'Add received material', icon: <AddIcon /> },
];

const SHELL =
  'mx-auto grid max-w-[88rem] px-4 md:px-6 lg:pl-[max(1.5rem,calc(5.5rem-max(0px,(100vw-88rem)/2)))]';

export function AppShell({ profile }: { profile: Profile }) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const isWide = useIsWide();
  const isReport = REPORTS.some(({ id }) => id === pathname);
  const items =
    profile.role === 'site'
      ? SITE_PAGES.map((item) => ({ ...item, href: item.id }))
      : [
          ...REPORTS.map((item) => ({ ...item, href: item.id + (isReport ? search : '') })),
          ...SETTINGS.map((item) => ({ ...item, href: item.id })),
        ];
  const actions = [
    {
      id: 'theme',
      title: theme === 'dark' ? 'Light mode' : 'Dark mode',
      icon: <ThemeIcon />,
      run: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
    },
    { id: 'tour', title: 'Take the tour', icon: <TourIcon />, run: () => requestTour() },
    { id: 'sign-out', title: 'Sign out', icon: <SignOutIcon />, run: () => void signOut() },
  ];
  return (
    <div className="min-h-dvh">
      {profile.role === 'admin' && <AutoBackup />}
      <header
        className={`${SHELL} relative z-[45] grid-cols-[1fr_auto] items-center gap-3 pt-[calc(14px+env(safe-area-inset-top))]`}
      >
        <Link to="/" className="flex w-fit items-center gap-2.5 text-inherit no-underline">
          <BrandMark />
          <BrandName />
        </Link>
        <div className="flex items-center gap-2.5">
          <div className="max-lg:hidden" data-tour="search">
            <Spotlight
              profile={profile}
              pages={items.map(({ id, title, icon }) => ({
                id,
                title,
                icon,
                run: () => void navigate(id),
              }))}
              actions={actions}
            />
          </div>
          <div data-tour="profile">
            <UserMenuDropdown
              userName={profile.username}
              userEmail={profile.role === 'admin' ? 'Administrator' : profile.site.name}
              align="right"
              items={actions.map(({ id, title, icon, run }) => ({
                id,
                label: title,
                icon,
                onClick: run,
              }))}
            />
          </div>
        </div>
      </header>
      <main className={`${SHELL} grid-cols-[minmax(0,1fr)] gap-5 pt-7 pb-36 lg:pb-16`}>
        <Outlet />
      </main>
      {isWide ? (
        <div key="side" className="fixed top-1/2 left-3 z-30 -translate-y-1/2">
          <MacDock items={items} activeId={pathname} />
        </div>
      ) : (
        <div
          key="bottom"
          className="pointer-events-none fixed inset-x-0 bottom-[calc(14px+env(safe-area-inset-bottom))] z-30"
        >
          <AppDock dockClassName="pointer-events-auto" items={items} activeId={pathname} />
        </div>
      )}
    </div>
  );
}
