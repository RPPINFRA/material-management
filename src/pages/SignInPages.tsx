import { useState, type ReactNode, type SubmitEvent } from 'react';
import { Navigate } from 'react-router';
import { Field } from '../components/Field';
import { InstallButton } from '../components/InstallButton';
import { PipeYard } from '../components/PipeYard';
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
    <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[1.25fr_minmax(400px,1fr)] lg:grid-rows-1">
      <header className="relative min-h-64 overflow-hidden bg-pipe px-6 pt-[calc(26px+env(safe-area-inset-top))] text-white lg:p-14">
        <p className="text-4xl leading-none font-extrabold tracking-tight text-balance lg:max-w-[8em] lg:text-7xl xl:text-8xl">
          Material Received List
        </p>
        <p className="mt-2 max-w-[34ch] lg:mt-4 lg:text-lg">
          Slips and stock for every site, with or without internet.
        </p>
        <PipeYard className="absolute -bottom-20 left-0 h-56 w-full lg:bottom-0 lg:h-[56%]" />
      </header>
      <main className="grid content-start justify-items-center px-6 py-8 lg:content-center">
        <div className="grid w-full max-w-96 gap-4">
          <h1>{props.title}</h1>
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
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-5"
                checked={passwordShown}
                onChange={(event) => setPasswordShown(event.target.checked)}
              />
              Show password
            </label>
            {error && !error.field && (
              <p role="alert" className="font-semibold text-bad">
                {error.message}
              </p>
            )}
            <button className="btn btn-main min-h-13 text-lg" disabled={busy}>
              {busy ? props.busyAction : props.action}
            </button>
          </form>
          <InstallButton />
        </div>
      </main>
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
