import { Link } from 'react-router';

interface FirstStepsProps {
  hasSite: boolean;
  hasSiteLogin: boolean;
}

/** Shown in place of a report until the first slip is saved. */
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
    <section className="grid max-w-2xl gap-4">
      <h2>No slips yet. Three steps to the first one:</h2>
      <ol className="grid gap-3">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className={`flex gap-3.5 rounded-lg border p-4 ${index === current ? 'border-link' : 'border-line'}`}
          >
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-full font-bold ${step.done ? 'bg-good text-paper' : 'bg-band'}`}
              aria-hidden="true"
            >
              {step.done ? '✓' : index + 1}
            </span>
            <div className="grid justify-items-start gap-1">
              <h3 className="font-bold">
                {step.title}
                {step.done && <span className="font-normal text-good"> Done</span>}
              </h3>
              <p className="text-soft">{step.text}</p>
              {index === current && index < 2 && (
                <Link className="btn btn-main mt-1.5" to="/admin/accounts">
                  {step.title}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
      <p>
        Slips on another device? <Link to="/admin/backup">Add its backup file</Link>.
      </p>
    </section>
  );
}
