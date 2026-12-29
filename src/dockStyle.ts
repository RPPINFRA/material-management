import { useSyncExternalStore } from 'react';

export type DockStyle = 'app' | 'mac';

const WIDE = '(min-width: 64rem)';
let current: DockStyle = 'app';
const listeners = new Set<() => void>();

function subscribeToStyle(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function subscribeToWidth(listener: () => void) {
  const query = window.matchMedia?.(WIDE);
  query?.addEventListener('change', listener);
  return () => query?.removeEventListener('change', listener);
}

export function setDockStyle(style: DockStyle) {
  current = style;
  listeners.forEach((listener) => listener());
}

export const useDockStyle = () => useSyncExternalStore(subscribeToStyle, () => current);

export const useIsWide = () =>
  useSyncExternalStore(subscribeToWidth, () => window.matchMedia?.(WIDE).matches ?? false);
