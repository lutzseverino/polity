import { Plural, Trans, useLingui } from "@lingui/react/macro";
import { AppButton as Button } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import type { Motion } from "../../model/motions";
import type { Side } from "../../model/ballot";
import { useMotionLabels } from "../useMotionLabels";

export function BallotMark({ side }: { side: Side }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {side === "Aye" ? (
        <path pathLength="1" d="M2.4 10.1 7.1 16Q12 8.3 18 3.2" />
      ) : (
        <>
          <path pathLength="1" d="M4.4 3.3 Q9 9 16.3 16.4" />
          <path pathLength="1" d="M16.4 3 Q9 8.7 3.4 16.8" />
        </>
      )}
    </svg>
  );
}

export function ReaderPoll({
  m,
  side,
  take,
}: {
  m: Motion;
  side?: Side;
  take: (s: Side) => void;
}) {
  const { t } = useLingui();
  const labels = useMotionLabels();
  const closed = m.status !== "Open";
  const count = m.publicYes + m.publicNo;
  const percent = count ? Math.round((m.publicYes * 100) / count) : 0;
  return (
    <div
      className={closed ? "opinion decision" : "opinion"}
      role="group"
      aria-label={t`Reader poll on motion ${m.id}`}
    >
      <div aria-live="polite" aria-atomic="true">
        {side ? (
          <>
            <strong key={side}>
              {percent}%{" "}
              {closed ? t`say it was the right call` : t`of readers are for it`}
            </strong>
            <AppText as="small" variant="edition">
              <Trans>Opinion only</Trans> ·{" "}
              <Plural value={count} one="# response" other="# responses" />{" "}
              <Trans>· Tap again to undo</Trans>
            </AppText>
          </>
        ) : (
          <>
            <strong>
              {closed ? t`Was it the right call?` : t`Reader poll`}
            </strong>
            <AppText as="small" variant="edition">
              {closed
                ? t`Reader poll · Your answer won’t change the result.`
                : t`Your opinion doesn’t count toward the vote.`}
            </AppText>
          </>
        )}
      </div>
      <div className="choices">
        {(["Aye", "Nay"] as const).map((s) => (
          <Button
            variant="ghost"
            key={s}
            onClick={() => take(s)}
            aria-pressed={s === side}
            data-vote={s === "Aye" ? "aye" : "nay"}
          >
            <BallotMark side={s} />
            {closed ? labels.verdict[s] : s === "Aye" ? t`For` : t`Against`}
          </Button>
        ))}
      </div>
    </div>
  );
}
