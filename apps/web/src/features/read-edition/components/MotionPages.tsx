import { OfficeDuties } from "./OfficeDuties";
import type { GroupCharter } from "../model/government";
import { Trans } from "@lingui/react/macro";
import { ArrowRight, FileText } from "lucide-react";

import type { Story } from "../model/ballot";
import { EditionLink } from "./EditionLink";
import { FeedMotion, type FeedMotionModel } from "./FeedMotion";
import { Discussion, type DiscussionProps } from "./Discussion";

export function StoryPage({
  edition,
  story,
  charter,
  ...thread
}: DiscussionProps & {
  edition: FeedMotionModel;
  story: Story;
  charter?: GroupCharter;
}) {
  return (
    <div className="edition-story">
      <div>
        <FeedMotion expanded story={story} edition={edition} />
        {story.status !== "Open" && (
          <EditionLink
            className="record-tab"
            data-print="lead"
            nav={edition.nav}
            page="decision"
            id={story.id}
            anchorId={`vote-${story.id}`}
          >
            <FileText aria-hidden="true" />
            <span>
              <Trans>View decision</Trans>{" "}
              <span aria-hidden="true">№ {story.id}</span>
            </span>
            <ArrowRight aria-hidden="true" />
          </EditionLink>
        )}
      </div>
      {story.status === "Open" && (
        <OfficeDuties story={story} charter={charter} nav={edition.nav} />
      )}
      <Discussion
        key={`${story.id}-${thread.name}`}
        kind="motion"
        replies={story.replies}
        {...thread}
      />
    </div>
  );
}
