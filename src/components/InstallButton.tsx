import { useEffect, useState } from 'react';

/** Chromium only, so it is missing from the TypeScript DOM types. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

/** Shown only when the browser offers to install the app. */
export function InstallButton() {
  const [offer, setOffer] = useState<InstallPromptEvent>();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener(
      'beforeinstallprompt',
      (event) => {
        event.preventDefault();
        setOffer(event as InstallPromptEvent);
      },
      { signal },
    );
    window.addEventListener('appinstalled', () => setOffer(undefined), { signal });
    return () => controller.abort();
  }, []);

  if (!offer) return null;
  return (
    <button
      type="button"
      className="btn w-full"
      onClick={() => {
        setOffer(undefined);
        void offer.prompt();
      }}
    >
      Install app
    </button>
  );
}
