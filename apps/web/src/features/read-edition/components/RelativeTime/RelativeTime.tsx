import { useLingui } from "@lingui/react/macro";
import { useCallback, useSyncExternalStore } from "react";

import { minute } from "../../model/time";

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

export function BallotDeadline({
  motion,
}: {
  motion: { closesAt?: number; closes?: string };
}) {
  return motion.closesAt === undefined ? (
    motion.closes
  ) : (
    <Countdown deadline={motion.closesAt} />
  );
}

function Countdown({ deadline }: { deadline: number }) {
  const { t, i18n } = useLingui();
  const minutes = useSyncExternalStore(
    useCallback((notify) => subscribe(deadline, notify), [deadline]),
    () => {
      const remaining = Math.ceil((deadline - Date.now()) / minute);
      // Keep the snapshot stable until the displayed unit changes.
      return remaining >= 60
        ? Math.ceil(remaining / 60) * 60
        : Math.max(remaining, 0);
    },
  );
  if (minutes <= 0) return t`Deadline reached`;
  if (minutes < 60) return t`${i18n.number(minutes)}m left`;
  const hours = minutes / 60;
  return hours % 24 === 0
    ? t`${i18n.number(hours / 24)}d left`
    : t`${i18n.number(hours)}h left`;
}

export function RelativeTime({ createdAt }: { createdAt: number }) {
  const { t, i18n } = useLingui();
  const minutes = useSyncExternalStore(
    useCallback((notify) => subscribe(createdAt, notify), [createdAt]),
    () => Math.floor((Date.now() - createdAt) / minute),
  );
  const hours = Math.floor(minutes / 60);
  const date = new Date(createdAt);

  function label() {
    if (minutes < 1) return t`Just now`;
    if (minutes < 60) return t`${minutes}m ago`;
    if (hours < 24) return t`${hours}h ago`;
    if (hours < 48) return t`Yesterday`;
    return i18n.date(date, { dateStyle: "medium" });
  }

  return (
    <time
      dateTime={date.toISOString()}
      title={i18n.date(date, { dateStyle: "medium", timeStyle: "short" })}
    >
      {label()}
    </time>
  );
}
