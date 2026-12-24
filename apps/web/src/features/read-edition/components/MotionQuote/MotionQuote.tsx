import { MotionFolio } from "../Letterhead";
import { Trans } from "@lingui/react/macro";
import { Seal } from "../../edition/brand";
import type { Story } from "../../model/ballot";
import { useMotionLabels } from "../useMotionLabels";

// The preview, picker and published quote share the same printed reference.
// The enclosing control owns the action (select, change or read).
export function MotionQuote({
  story,
  compact = false,
}: {
  story: Story;
  compact?: boolean;
}) {
  const { status } = useMotionLabels();
  return (
    <span className="motion-quote">
      {!compact && <MotionFolio story={story} />}
      <span className="quote-credit">
        <span className="quote-group">
          <Seal name={story.group} mono />
          <span>{story.group}</span>
        </span>
        {(compact || story.status !== "Open") && (
          <span className="quote-meta">
            {compact && (
              <span className="quote-id">
                <Trans>Motion № {story.id}</Trans>
              </span>
            )}
            <span className="quote-status" data-status={story.status}>
              {status[story.status]}
            </span>
          </span>
        )}
      </span>
      <span className="quote-headline">{story.title}</span>
    </span>
  );
}
