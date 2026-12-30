import { Link } from 'react-router';
import { requestTour } from '../../tour/progress';

interface FirstStepsProps {
  hasSite: boolean;
  hasSiteLogin: boolean;
}

export function FirstSteps({ hasSite, hasSiteLogin }: FirstStepsProps) {
  const steps = [
    {
      title: 'Add a site',
      text: 'Such as NWS, or BHEL with Varanasi as its subsite.',
      look: 'mesh-received',
      done: hasSite,
    },
    {
      title: 'Add a login for the site',
      text: 'For the people who enter slips there. The app shows them how on their first day.',
      look: 'mesh-issued',
      done: hasSiteLogin,
    },
    {
      title: 'Watch the first slip arrive',
      text: 'Sign out and sign in with the site login to enter it. Your Overview then fills itself.',
      look: 'mesh-stock',
      done: false,
    },
  ];
  const current = steps.findIndex((step) => !step.done);
  return (
    <section className="grid gap-8 pt-2">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="grid max-w-2xl gap-3">
          <h1>Your first site is three steps away</h1>
          <p className="text-lg text-neutral-600">
            After that, this page shows what every site received, used and has left.
          </p>
        </div>
        <button type="button" className="btn h-12 rounded-full px-6" onClick={() => requestTour()}>
          Take the tour
        </button>
      </div>
      <ol className="grid gap-4 lg:grid-cols-3">
        {steps.map(({ title, text, look, done }, index) => {
          const isCurrent = index === current;
          return (
            <li
              key={title}
              aria-current={isCurrent ? 'step' : undefined}
              className={`mesh ${look} grid content-between gap-10 rounded-[1.9rem] p-7 transition-opacity lg:min-h-[23rem] ${isCurrent ? '' : 'opacity-75'}`}
            >
              <span className="flex items-center justify-between text-base font-semibold">
                <span className="grid size-11 place-items-center rounded-full bg-[#fff] text-lg text-[#1e293b]">
                  {done ? '✓' : index + 1}
                </span>
                {done && 'Done'}
              </span>
              <span className="grid justify-items-start gap-2">
                <h2 className="text-2xl! leading-tight text-current!">{title}</h2>
                <span className="text-base leading-snug">{text}</span>
                {isCurrent && index < 2 && (
                  <Link
                    className="mt-4 inline-flex h-12 items-center rounded-full bg-[#fff] px-6 font-semibold text-[#1e293b] no-underline"
                    to="/admin/accounts"
                  >
                    {title}
                  </Link>
                )}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-base text-neutral-600">
        Do you have a backup file?{' '}
        <Link className="link" to="/admin/backup">
          Restore it
        </Link>
      </p>
    </section>
  );
}
