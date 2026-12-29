import { useSyncExternalStore } from 'react';

export const LOGOS = ['Cut R', 'Bridge', 'RPP'] as const;
export type Logo = (typeof LOGOS)[number];

let current: Logo = LOGOS[0];
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function chooseLogo(logo: Logo) {
  current = logo;
  listeners.forEach((listener) => listener());
}

export const useLogo = () => useSyncExternalStore(subscribe, () => current);
