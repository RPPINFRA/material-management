import { useState, type SubmitEvent } from 'react';
import { Navigate } from 'react-router';
import { BrandMark, BrandName } from '../components/Brand';
import { Field } from '../components/Field';
import { InstallButton } from '../components/InstallButton';
import { PrintingSlip } from '../components/PrintingSlip';
import { setUpDevice, signIn } from '../data/accounts';
import { messageOf, UserError } from '../data/errors';
import { useSession } from '../session';

interface EntrancePageProps {
  title: string;
  intro: string;
  action: string;
  busyAction: string;
  passwordAutoComplete: 'new-password' | 'current-password';
  onSubmit: (username: string, password: string) => Promise<void>;
}

function EntrancePage(props: EntrancePageProps) {
  const [busy, setBusy] = useState(false);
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
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <main className="mx-auto grid w-full max-w-md content-center gap-9 px-6 py-12">
        <div className="flex items-center gap-2.5">
          <BrandMark className="size-12" />
          <BrandName />
        </div>
        <div className="grid gap-2">
          <h1>{props.title}</h1>
          <p className="text-sm leading-relaxed text-neutral-500">{props.intro}</p>
        </div>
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
            type="password"
            required
            autoComplete={props.passwordAutoComplete}
            error={errorFor('password')}
          />
          {error && !error.field && (
            <p role="alert" className="text-sm font-medium text-red-600">
              {error.message}
            </p>
          )}
          <button className="btn btn-main mt-1" disabled={busy}>
            {busy ? props.busyAction : props.action}
          </button>
        </form>
        <InstallButton />
        <p className="text-xs text-neutral-500">
          College project demo. Interface built with{' '}
          <a className="link" href="https://opensourceui.in" rel="noreferrer">
            OpenSourceUI
          </a>
          .
        </p>
      </main>
      <PrintingSlip />
    </div>
  );
}

export function SignInPage() {
  const { isSetUp, profile } = useSession();
  if (profile || !isSetUp) return <Navigate to="/" replace />;
  return (
    <EntrancePage
      title="Sign in"
      intro="Slips and stock for every site, with or without internet."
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
      intro="Create the administrator login. You can then add sites and their logins, or add a backup file from another device. Keep the password safe, because it cannot be recovered."
      action="Create administrator"
      busyAction="Creating…"
      passwordAutoComplete="new-password"
      onSubmit={setUpDevice}
    />
  );
}
