import { useEffect, useState } from 'react';

interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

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
