import { useState, type ReactNode, type SubmitEvent } from 'react';
import { Navigate } from 'react-router';
import { BrandMark } from '../components/Brand';
import { Field } from '../components/Field';
import { InstallButton } from '../components/InstallButton';
import { SteelRing } from '../components/SteelRing';
import { setUpDevice, signIn } from '../data/accounts';
import { messageOf, UserError } from '../data/errors';
import { useSession } from '../session';

interface EntrancePageProps {
  title: string;
  intro?: ReactNode;
  action: string;
  busyAction: string;
  passwordAutoComplete: 'new-password' | 'current-password';
  onSubmit: (username: string, password: string) => Promise<void>;
}

function EntrancePage(props: EntrancePageProps) {
  const [busy, setBusy] = useState(false);
  const [passwordShown, setPasswordShown] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string | undefined }>();

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(undefined);
    try {
      await props.onSubmit(form.get('username') as string, form.get('password') as string);
    } catch (problem) {
      setError({
        message: messageOf(problem, 'This device could not open the app data. Try again.'),
        field: problem instanceof UserError ? problem.field : undefined,
      });
      setBusy(false);
    }
  }

  const errorFor = (field: string) => (error?.field === field ? error.message : undefined);

  return (
    <div className="edge relative isolate grid min-h-dvh items-center gap-x-10 gap-y-12 overflow-clip py-12 lg:grid-cols-[1.15fr_1fr]">
      <div className="glow fixed inset-0 -z-20" />
      <header className="mx-auto grid w-full max-w-2xl gap-6 max-lg:justify-items-center max-lg:text-center">
        <BrandMark className="size-11" />
        <p className="text-[clamp(3rem,8vw,7.2rem)] leading-[0.93] font-normal text-balance tracking-[-0.06em]">
          Material Received List
        </p>
        <p className="max-w-[34ch] text-lg text-soft text-balance sm:text-xl">
          Slips and stock for every site, with or without internet.
        </p>
      </header>
      <div className="relative isolate mx-auto grid w-full max-w-104 place-items-center">
        <SteelRing className="absolute -z-10 w-[clamp(33rem,45vw,41rem)]" />
        <main className="card grid w-full gap-4">
          <h1 className="text-3xl tracking-[-0.03em] sm:text-3xl">{props.title}</h1>
          {props.intro}
          <form className="grid gap-4" onSubmit={(event) => void submit(event)}>
            <Field
              label="User name"
              name="username"
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              error={errorFor('username')}
            />
            <Field
              label="Password"
              name="password"
              type={passwordShown ? 'text' : 'password'}
              required
              autoComplete={props.passwordAutoComplete}
              error={errorFor('password')}
            />
            <label className="flex items-center gap-2.5 text-soft">
              <input
                type="checkbox"
                className="size-5 accent-ink"
                checked={passwordShown}
                onChange={(event) => setPasswordShown(event.target.checked)}
              />
              Show password
            </label>
            {error && !error.field && (
              <p role="alert" className="font-medium text-bad">
                {error.message}
              </p>
            )}
            <button className="btn btn-main min-h-13 text-lg" disabled={busy}>
              {busy ? props.busyAction : props.action}
            </button>
          </form>
          <InstallButton />
        </main>
      </div>
    </div>
  );
}

export function SignInPage() {
  const { isSetUp, profile } = useSession();
  if (profile || !isSetUp) return <Navigate to="/" replace />;
  return (
    <EntrancePage
      title="Sign in"
      action="Sign in"
      busyAction="Signing in…"
      passwordAutoComplete="current-password"
      onSubmit={signIn}
    />
  );
}

export function SetUpPage() {
  const { isSetUp } = useSession();
  if (isSetUp) return <Navigate to="/" replace />;
  return (
    <EntrancePage
      title="Set up this device"
      intro={
        <p className="text-soft">
          Create the administrator login. You can then add sites and their logins, or add a backup
          file from another device. Keep the password safe, because it cannot be recovered.
        </p>
      }
      action="Create administrator"
      busyAction="Creating…"
      passwordAutoComplete="new-password"
      onSubmit={setUpDevice}
    />
  );
}
