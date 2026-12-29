import { useEffect } from 'react';
import { Link, useRouteError } from 'react-router';

export function NotFoundPage() {
  return (
    <main className="grid min-h-dvh px-6 content-center justify-items-center gap-6 text-center">
      <h1>Page not found</h1>
      <p>
        <Link className="link" to="/">
          Go to the first page
        </Link>
      </p>
    </main>
  );
}

export function ErrorPage() {
  const error = useRouteError();
  useEffect(() => console.error(error), [error]);
  return (
    <main
      className="grid min-h-dvh px-6 content-center justify-items-center gap-6 text-center"
      role="alert"
    >
      <h1>The app cannot open its data</h1>
      <p className="max-w-prose text-neutral-600">
        Turn off private browsing or free some space on this device, then open the app again.
      </p>
      <button type="button" className="btn btn-main" onClick={() => location.reload()}>
        Try again
      </button>
    </main>
  );
}
