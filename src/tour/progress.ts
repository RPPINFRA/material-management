import { useSyncExternalStore } from 'react';

export type TourRole = 'admin' | 'site';
export type TourPart = 'story' | 'guide';

const PREFIX = 'tour';
const seenHere = new Set<string>();
const listeners = new Set<() => void>();
let requested: TourPart | null = null;
let version = 0;

const keyOf = (part: TourPart, role: TourRole) => `${PREFIX}-${part}-${role}`;

function notify() {
  version++;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function hasSeen(part: TourPart, role: TourRole): boolean {
  const key = keyOf(part, role);
  if (seenHere.has(key)) return true;
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

export function markSeen(role: TourRole, ...parts: TourPart[]) {
  for (const part of parts) {
    const key = keyOf(part, role);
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
