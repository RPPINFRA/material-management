import type { ReactNode } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { signOut } from '../data/accounts';
import type { Profile } from '../data/types';
import { useDockStyle, useIsWide } from '../dockStyle';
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
  { id: '/admin/issues', title: 'Issue history', icon: <HistoryIcon /> },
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

const TILES: Record<string, string> = {
  '/admin': 'from-[#19c5e6] to-[#0050c8]',
  '/admin/stock': 'from-[#7fd9ab] to-[#13694c]',
  '/admin/slips': 'from-[#ffd84d] to-[#ff8a00]',
  '/admin/issues': 'from-[#5fd3f3] to-[#0277c8]',
  '/admin/accounts': 'from-[#7f8da3] to-[#3a4659]',
  '/admin/backup': 'from-[#5d6b80] to-[#232c3b]',
  '/site': 'from-[#ffd84d] to-[#ff8a00]',
  '/site/new': 'from-[#19c5e6] to-[#0050c8]',
};

const Tile = ({ id, children }: { id: string; children: ReactNode }) => (
  <span
    className={`grid size-full place-items-center rounded-[27%] bg-linear-to-br text-[#fff] shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] [&>svg]:size-[52%] ${TILES[id] ?? ''}`}
  >
    {children}
  </span>
);

export function AppShell({ profile }: { profile: Profile }) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const dockStyle = useDockStyle();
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
    { id: 'sign-out', title: 'Sign out', icon: <SignOutIcon />, run: () => void signOut() },
  ];
  return (
    <div className="min-h-dvh">
      <header className="relative z-[45] mx-auto grid max-w-[88rem] grid-cols-[1fr_auto] items-center gap-3 px-4 pt-[calc(14px+env(safe-area-inset-top))] lg:grid-cols-[1fr_auto_1fr] md:px-6">
        <Link to="/" className="flex w-fit items-center gap-2.5 text-inherit no-underline">
          <BrandMark />
          <BrandName />
        </Link>
        <div className="max-lg:hidden">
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
        <div className="justify-self-end">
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
      </header>
      <main className="mx-auto grid max-w-[88rem] grid-cols-[minmax(0,1fr)] gap-5 px-4 pt-7 pb-36 md:px-6 lg:pb-16 lg:pl-28">
        <Outlet />
      </main>
      {isWide ? (
        <div
          key="side"
          className="fixed top-1/2 left-[max(1.5rem,calc((100vw-88rem)/2+1.5rem))] z-30 -translate-y-1/2"
        >
          {dockStyle === 'mac' ? (
            <MacDock
              items={items.map(({ id, title, icon, href }) => ({
                title,
                href,
                isActive: id === pathname,
                icon: <Tile id={id}>{icon}</Tile>,
              }))}
            />
          ) : (
            <AppDock isVertical items={items} activeId={pathname} />
          )}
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
