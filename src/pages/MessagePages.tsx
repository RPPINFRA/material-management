import { useEffect } from 'react';
import { Link, useRouteError } from 'react-router';

export function NotFoundPage() {
  return (
    <main className="edge glow grid min-h-dvh content-center justify-items-center gap-6 text-center">
      <h1>Page not found</h1>
      <p>
        <Link to="/">Go to the first page</Link>
      </p>
    </main>
  );
}

export function ErrorPage() {
  const error = useRouteError();
  useEffect(() => console.error(error), [error]);
  return (
    <main
      className="edge glow grid min-h-dvh content-center justify-items-center gap-6 text-center"
      role="alert"
    >
      <h1>The app cannot open its data</h1>
      <p className="max-w-prose">
        Turn off private browsing or free some space on this device, then open the app again.
      </p>
      <button type="button" className="btn btn-main" onClick={() => location.reload()}>
        Try again
      </button>
    </main>
  );
}
