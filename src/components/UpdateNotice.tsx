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
      className="fixed inset-x-4 bottom-[calc(16px+env(safe-area-inset-bottom))] mx-auto flex max-w-md flex-wrap items-center gap-2.5 glass glass-strong z-40 rounded-[1.9rem] p-2 pl-6"
    >
      <span className="mr-auto font-medium">New version ready</span>
      <button type="button" className="btn btn-main" onClick={() => void updateServiceWorker()}>
        Update
      </button>
      <button type="button" className="btn" onClick={() => setNeedRefresh(false)}>
        Later
      </button>
    </div>
  );
}
