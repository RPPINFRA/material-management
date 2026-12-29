import { useSyncExternalStore } from 'react';

export type TourRole = 'admin' | 'site';
export type TourPart = 'story' | 'guide';

const PREFIX = 'tour';
const seenHere = new Set<string>();
const listeners = new Set<() => void>();
let requested: TourPart | null = null;
let version = 0;

const keyOf = (part: TourPart, userKey: string) => `${PREFIX}-${part}-${userKey}`;

function notify() {
  version++;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function hasSeen(part: TourPart, userKey: string): boolean {
  const key = keyOf(part, userKey);
  if (seenHere.has(key)) return true;
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

export function markSeen(userKey: string, ...parts: TourPart[]) {
  for (const part of parts) {
    const key = keyOf(part, userKey);
    seenHere.add(key);
    try {
      localStorage.setItem(key, 'seen');
    } catch {
      continue;
    }
  }
  requested = null;
  notify();
}

export function forgetTour() {
  seenHere.clear();
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(`${PREFIX}-`)) localStorage.removeItem(key);
    }
  } catch {
    seenHere.clear();
  }
  notify();
}

export function requestTour(part: TourPart = 'story') {
  requested = part;
  notify();
}

export function useTourRequest(): TourPart | null {
  useSyncExternalStore(subscribe, () => version);
  return requested;
}
