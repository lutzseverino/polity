import { useLingui } from "@lingui/react/macro";
import { useMinuteSnapshot } from "../../hooks/useMinuteSnapshot";
import { minute } from "../../model/time";

export function RelativeTime({ createdAt }: { createdAt: number }) {
  const { t, i18n } = useLingui();
  const minutes = useMinuteSnapshot(createdAt, () =>
    Math.floor((Date.now() - createdAt) / minute),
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
