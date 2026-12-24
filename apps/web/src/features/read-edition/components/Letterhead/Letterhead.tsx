import { Trans } from "@lingui/react/macro";
import type { Story } from "../../model/ballot";
import { smallNib } from "../../edition/wordmark";

// Used on the letter itself, both before and after publication.
export function Letterhead() {
  return (
    <span className="paper-header backchat-letterhead" aria-hidden="true">
      <span>
        <Trans>Correspondence</Trans>
      </span>
      <svg viewBox="0 0 90 40" fill="none" stroke="currentColor">
        <circle cx="68" cy="20" r="18" strokeWidth="1.5" />
        <circle cx="68" cy="20" r="15" strokeDasharray="1 1.8" />
        <path
          d={smallNib}
          transform="translate(68 10) scale(.2)"
          stroke="none"
          fill="currentColor"
        />
        {[12, 17, 22, 27].map((y) => (
          <path
            key={y}
            d={`M1 ${y} q8 -4 16 0 t16 0 t16 0 t12 0`}
            strokeWidth="1.4"
          />
        ))}
      </svg>
    </span>
  );
}

export function MotionFolio({ story }: { story?: Story }) {
  return (
    <span className="paper-header decision-folio">
      <span>
        {story ? (
          story.status === "Open" ? (
            <Trans>Open vote</Trans>
          ) : (
            <Trans>On the record</Trans>
          )
        ) : (
          <Trans>Private draft</Trans>
        )}
      </span>
      <span>
        {story ? <Trans>Motion № {story.id}</Trans> : <Trans>Unfiled</Trans>}
      </span>
    </span>
  );
}
