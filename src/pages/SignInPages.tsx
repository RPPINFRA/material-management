import { useState, type ReactNode, type SubmitEvent } from 'react';
import { Navigate } from 'react-router';
import { BrandMark } from '../components/Brand';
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
    <div
      className="edge relative isolate grid min-h-dvh items-center gap-x-10 gap-y-7 overflow-clip py-10 max-lg:content-start lg:grid-cols-[1.2fr_1fr]"
      data-busy={busy}
    >
      <div className="scene fixed inset-0 -z-20" />
      <PipeYard className="absolute inset-x-0 bottom-0 -z-10" />
      <header className="grid w-full gap-4 self-start text-white max-lg:justify-items-center max-lg:text-center lg:pt-[9vh] lg:pl-[3vw]">
        <BrandMark white className="size-16 sm:size-20" />
        <p className="text-[clamp(2.3rem,4.1vw,4.7rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-balance lg:whitespace-nowrap">
          RPP Infra Projects Limited
        </p>
        <p className="text-[clamp(1.35rem,2.4vw,2.2rem)] font-normal tracking-[-0.02em] text-white/90">
          Material Management
        </p>
      </header>
      <main className="card glass-strong mx-auto grid w-full max-w-104 gap-4">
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
          <label className="flex items-center gap-2.5">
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
