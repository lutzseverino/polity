import { useLingui } from "@lingui/react/macro";
import { useMinuteSnapshot } from "../../hooks/useMinuteSnapshot";
import { minute } from "../../model/time";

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
  const minutes = useMinuteSnapshot(deadline, () => {
    const remaining = Math.ceil((deadline - Date.now()) / minute);
    // Keep the snapshot stable until the displayed unit changes.
    return remaining >= 60
      ? Math.ceil(remaining / 60) * 60
      : Math.max(remaining, 0);
  });
  if (minutes <= 0) return t`Deadline reached`;
  if (minutes < 60) return t`${i18n.number(minutes)}m left`;
  const hours = minutes / 60;
  return hours % 24 === 0
    ? t`${i18n.number(hours / 24)}d left`
    : t`${i18n.number(hours)}h left`;
}
