import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

const CHECK_EVERY_MS = 60 * 60 * 1000;

export function UpdateNotice() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: (_url, registered) => setRegistration(registered) });

  useEffect(() => {
    if (!registration) return;
    const timer = setInterval(() => {
      if (navigator.onLine) registration.update().catch(() => {});
    }, CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, [registration]);

  if (!needRefresh) return null;
  return (
    <div
      role="alert"
      className="fixed inset-x-4 bottom-24 z-40 mx-auto flex max-w-md flex-wrap items-center gap-2 rounded-2xl bg-white p-2.5 pl-5 text-sm shadow-[0_0_0_1px_var(--color-neutral-200),0_24px_60px_-18px_rgba(24,24,27,0.35)]"
    >
      <span className="mr-auto font-medium">New version ready</span>
      <button
        type="button"
        className="btn bg-neutral-950 text-white hover:bg-neutral-800"
        onClick={() => void updateServiceWorker()}
      >
        Update
      </button>
      <button type="button" className="btn" onClick={() => setNeedRefresh(false)}>
        Later
      </button>
    </div>
  );
}
