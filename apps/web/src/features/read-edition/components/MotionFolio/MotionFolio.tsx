import { Trans } from "@lingui/react/macro";
import type { Story } from "../../model/ballot";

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
