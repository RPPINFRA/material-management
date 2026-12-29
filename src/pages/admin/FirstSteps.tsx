import { Link } from 'react-router';

interface FirstStepsProps {
  hasSite: boolean;
  hasSiteLogin: boolean;
}

export function FirstSteps({ hasSite, hasSiteLogin }: FirstStepsProps) {
  const steps = [
    {
      title: 'Add a site',
      text: 'A site is a place that receives material.',
      done: hasSite,
    },
    {
      title: 'Add a login for the site',
      text: 'Choose the site under “Can open”. This is the login for the people who enter slips.',
      done: hasSiteLogin,
    },
    {
      title: 'Enter the first slip',
      text: 'Sign out, then sign in with the site login. An administrator cannot enter slips.',
      done: false,
    },
  ];
  const current = steps.findIndex((step) => !step.done);
  return (
    <section className="mx-auto grid w-full max-w-xl gap-8 pt-6">
      <h1>Three steps to the first slip</h1>
      <ol className="surface grid">
        {steps.map((step, index) => {
          const isCurrent = index === current;
          return (
            <li
              key={step.title}
              className="grid grid-cols-[2.25rem_1fr] gap-x-4 border-neutral-100 py-5 not-first:border-t"
            >
              <span
                className={`grid size-9 place-items-center rounded-full figures text-sm ${step.done ? 'bg-emerald-50 text-emerald-700' : isCurrent ? 'bg-neutral-950 text-white' : 'bg-neutral-100 text-neutral-500'}`}
                aria-hidden="true"
              >
                {step.done ? '✓' : index + 1}
              </span>
              <div className="grid justify-items-start gap-1">
                <h2 className={isCurrent || step.done ? '' : 'text-neutral-500!'}>
                  {step.title}
                  {step.done && <span className="font-normal text-emerald-700"> Done</span>}
                </h2>
                <p className="text-sm text-neutral-500">{step.text}</p>
                {isCurrent && index < 2 && (
                  <Link className="btn btn-main mt-3" to="/admin/accounts">
                    {step.title}
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="text-sm text-neutral-600">
        Slips on another device?{' '}
        <Link className="link" to="/admin/backup">
          Add its backup file
        </Link>
        .
      </p>
    </section>
  );
}
