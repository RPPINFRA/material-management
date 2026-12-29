import { useLiveQuery } from 'dexie-react-hooks';
import { Navigate, Outlet, ScrollRestoration, type RouteObject } from 'react-router';
import { getProfile, hasUsers, signOut } from './data/accounts';
import type { Profile } from './data/types';
import { AccountsPage } from './pages/admin/AccountsPage';
import { AdminNav } from './pages/admin/AdminNav';
import { IssuesPage } from './pages/admin/IssuesPage';
import { OverviewPage } from './pages/admin/OverviewPage';
import { SlipsPage } from './pages/admin/SlipsPage';
import { StockPage } from './pages/admin/StockPage';
import { ErrorPage, NotFoundPage } from './pages/MessagePages';
import { NewSlipPage } from './pages/NewSlipPage';
import { SetUpPage, SignInPage } from './pages/SignInPages';
import { SitePage } from './pages/SitePage';
import { SessionContext, useSession } from './session';

const HOME = { admin: '/admin', site: '/site' } as const;

const Opening = () => <p className="p-6">Opening…</p>;

/** Loads who is signed in before showing any page. */
function Root() {
  const session = useLiveQuery(async () => {
    const [isSetUp, profile] = await Promise.all([hasUsers(), getProfile()]);
    return { isSetUp, profile };
  }, []);
  if (!session) return <Opening />;
  return (
    <SessionContext value={session}>
      <Outlet />
      <ScrollRestoration />
    </SessionContext>
  );
}

function RedirectHome() {
  const { isSetUp, profile } = useSession();
  if (profile) return <Navigate to={HOME[profile.role]} replace />;
  return <Navigate to={isSetUp ? '/login' : '/setup'} replace />;
}

/** The header around every page for one role. Anyone else is sent to their own first page. */
function SignedInLayout({ role }: { role: Profile['role'] }) {
  const { profile } = useSession();
  if (profile?.role !== role) return <RedirectHome />;
  return (
    <>
      <header className="pipe-bar edge flex flex-wrap items-center gap-x-3 gap-y-1.5 sm:gap-x-6 pt-[calc(14px+env(safe-area-inset-top))] pb-9 text-white">
        <span className="mr-auto text-lg sm:text-xl font-extrabold">Material Received List</span>
        <span className="text-sm text-[#c9ced7]">{profile.username}</span>
        <button type="button" className="btn border-[#777]" onClick={() => void signOut()}>
          Sign out
        </button>
      </header>
      {role === 'admin' && <AdminNav />}
      <main className="edge grid gap-4 py-7">
        <Outlet />
      </main>
    </>
  );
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
        ],
      },
      {
        path: 'admin',
        element: <SignedInLayout role="admin" />,
        children: [
          { index: true, element: <OverviewPage /> },
          { path: 'stock', element: <StockPage /> },
          { path: 'slips', element: <SlipsPage /> },
          { path: 'issues', element: <IssuesPage /> },
          { path: 'accounts', element: <AccountsPage /> },
          {
            // Loaded on demand, because checking backup files needs a large library.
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
