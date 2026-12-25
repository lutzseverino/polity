import { useCallback, useSyncExternalStore } from "react";

import { minute } from "../model/time";

// Only the nearest visible minute boundary needs a timer. An item created
// between ticks still advances a minute after publication.
const listeners = new Map<() => void, number>();
let timer: number | undefined;
let nextTick = Infinity;

function schedule(createdAt: number, now: number) {
  // Timestamps before and after now share the same minute boundaries.
  const next =
    createdAt + (Math.floor((now - createdAt) / minute) + 1) * minute;
  if (next >= nextTick) return;
  window.clearTimeout(timer);
  nextTick = next;
  timer = window.setTimeout(tick, next - now);
}

function tick() {
  nextTick = Infinity;
  const now = Date.now();
  for (const [notify, createdAt] of listeners) {
    schedule(createdAt, now);
    notify();
  }
}

function subscribe(createdAt: number, notify: () => void) {
  listeners.set(notify, createdAt);
  schedule(createdAt, Date.now());
  return () => {
    listeners.delete(notify);
    if (!listeners.size) {
      window.clearTimeout(timer);
      nextTick = Infinity;
    }
  };
}

// Re-reads the snapshot at each minute boundary relative to the timestamp.
export function useMinuteSnapshot(timestamp: number, read: () => number) {
  return useSyncExternalStore(
    useCallback((notify) => subscribe(timestamp, notify), [timestamp]),
    read,
  );
}
