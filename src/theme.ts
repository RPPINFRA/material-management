import { useSyncExternalStore } from 'react';

type Theme = 'light' | 'dark';

const STORAGE_KEY = 'theme';
const listeners = new Set<() => void>();
const deviceIsDark = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

function show(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#0d0f11' : '#ffffff');
}

export function startTheme() {
  let saved: string | null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    saved = null;
  }
  if (saved === 'light' || saved === 'dark') show(saved);
}

export function setTheme(theme: Theme) {
  show(theme);
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    return;
  } finally {
    listeners.forEach((listener) => listener());
  }
}

const readTheme = (): Theme => {
  const chosen = document.documentElement.dataset.theme;
  if (chosen === 'light' || chosen === 'dark') return chosen;
  return deviceIsDark() ? 'dark' : 'light';
};

function subscribe(listener: () => void) {
  const device = window.matchMedia?.('(prefers-color-scheme: dark)');
  listeners.add(listener);
  device?.addEventListener('change', listener);
  return () => {
    listeners.delete(listener);
    device?.removeEventListener('change', listener);
  };
}

export const useTheme = () => useSyncExternalStore(subscribe, readTheme);
