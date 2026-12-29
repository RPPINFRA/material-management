import { useLiveQuery } from 'dexie-react-hooks';
import { Navigate, Outlet, ScrollRestoration, type RouteObject } from 'react-router';
import { AppShell } from './components/AppShell';
import { getProfile, hasUsers } from './data/accounts';
import type { Profile } from './data/types';
import { AccountsPage } from './pages/admin/AccountsPage';
import { HistoryPage } from './pages/admin/HistoryPage';
import { OverviewPage } from './pages/admin/OverviewPage';
import { SlipsPage } from './pages/admin/SlipsPage';
import { StockPage } from './pages/admin/StockPage';
import { EditSlipPage } from './pages/EditSlipPage';
import { ErrorPage, NotFoundPage } from './pages/MessagePages';
import { NewSlipPage } from './pages/NewSlipPage';
import { SetUpPage, SignInPage } from './pages/SignInPages';
import { SitePage } from './pages/SitePage';
import { Tour } from './tour/Tour';
import { SessionContext, useSession } from './session';

const HOME = { admin: '/admin', site: '/site' } as const;

const Opening = () => <p className="p-6 text-sm text-neutral-500">Opening…</p>;

function Root() {
  const session = useLiveQuery(async () => {
    const [isSetUp, profile] = await Promise.all([hasUsers(), getProfile()]);
    return { isSetUp, profile };
  }, []);
  if (!session) return <Opening />;
  return (
    <SessionContext value={session}>
      <Outlet />
      <Tour />
      <ScrollRestoration />
    </SessionContext>
  );
}

function RedirectHome() {
  const { isSetUp, profile } = useSession();
  if (profile) return <Navigate to={HOME[profile.role]} replace />;
  return <Navigate to={isSetUp ? '/login' : '/setup'} replace />;
}

function SignedInLayout({ role }: { role: Profile['role'] }) {
  const { profile } = useSession();
  return profile?.role === role ? <AppShell profile={profile} /> : <RedirectHome />;
}

export const routes: RouteObject[] = [
  {
    element: <Root />,
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <Opening />,
    children: [
      { index: true, element: <RedirectHome /> },
      { path: 'setup', element: <SetUpPage /> },
      { path: 'login', element: <SignInPage /> },
      {
        path: 'site',
        element: <SignedInLayout role="site" />,
        children: [
          { index: true, element: <SitePage /> },
          { path: 'new', element: <NewSlipPage /> },
          { path: 'edit/:id', element: <EditSlipPage /> },
        ],
      },
      {
        path: 'admin',
        element: <SignedInLayout role="admin" />,
        children: [
          { index: true, element: <OverviewPage /> },
          { path: 'stock', element: <StockPage /> },
          { path: 'slips', element: <SlipsPage /> },
          { path: 'issues', element: <HistoryPage /> },
          { path: 'accounts', element: <AccountsPage /> },
          {
            path: 'backup',
            lazy: async () => ({
              Component: (await import('./pages/admin/BackupPage')).BackupPage,
            }),
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
