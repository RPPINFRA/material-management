import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

const CHECK_EVERY_MS = 60 * 60 * 1000;

/** Makes the app work offline and offers new versions when they arrive. */
export function UpdateNotice() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: (_url, registered) => setRegistration(registered) });

  // An installed app can stay open for days, so look for a new version now and then.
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
      className="fixed inset-x-4 bottom-[calc(16px+env(safe-area-inset-bottom))] mx-auto flex max-w-md flex-wrap items-center gap-2.5 rounded-lg border border-line bg-paper px-4 py-3 shadow-xl"
    >
      <span className="mr-auto font-semibold">New version ready</span>
      <button type="button" className="btn btn-main" onClick={() => void updateServiceWorker()}>
        Update
      </button>
      <button type="button" className="btn" onClick={() => setNeedRefresh(false)}>
        Later
      </button>
    </div>
  );
}
