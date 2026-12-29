import { useSyncExternalStore } from 'react';

const WIDE = '(min-width: 64rem)';

function subscribe(listener: () => void) {
  const query = window.matchMedia?.(WIDE);
  query?.addEventListener('change', listener);
  return () => query?.removeEventListener('change', listener);
}

export const useIsWide = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia?.(WIDE).matches ?? false);
