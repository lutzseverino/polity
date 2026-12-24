import { Trans, useLingui } from "@lingui/react/macro";
import { ArrowDown, ArrowLeft, Trash2 } from "lucide-react";
import { AppButton } from "@/components/app/AppButton";
import type { Edition } from "../hooks/useEdition";
import { useNavigationHeight } from "../hooks/useNavigationHeight";
import { isProposalPage } from "../model/navigation";
import { GroupFlag } from "./GroupFlag";
import { useMotionLabels } from "./useMotionLabels";

function ReadingCredit({ edition }: { edition: Edition }) {
  const {
    current,
    invalidStory,
    selectedPost,
    nav: { page },
  } = edition;
  const { i18n } = useLingui();
  const labels = useMotionLabels();
  if (page === "post") return selectedPost?.author;
  if (invalidStory) return null;
  if (page === "group") {
    return (
      <span className="group-caption" aria-hidden="true">
        <GroupFlag
          name={current.group}
          design={edition.flags[current.groupId]}
        />
        <span>{current.group}</span>
      </span>
    );
  }
  if (page === "decision") {
    return (
      <Trans>
        {labels.status[current.status]} · {i18n.number(current.yes)} aye,{" "}
        {i18n.number(current.no)} nay
      </Trans>
    );
  }
  if (page === "story" || page === "reply") {
    return (
      <>
        <span className="reading-group">{current.group} · </span>
        <Trans>Motion № {current.id}</Trans>
      </>
    );
  }
  return null;
}

function jumpToDiscussion() {
  const title = document.getElementById("discussion-heading");
  title?.focus({ preventScroll: true });
  title?.scrollIntoView({ block: "start" });
}

// Keep one Back target across routes. Only the context and trailing action
// belong to the current page, regardless of how wide its content is.
export function PageNavigation({
  edition,
  discussion,
}: {
  edition: Edition;
  discussion: boolean;
}) {
  const { nav, draft, reason, group } = edition;
  const proposal = isProposalPage(nav.page);
  const canDiscard = proposal && Boolean(draft || reason || group);
  const bar = useNavigationHeight<HTMLDivElement>("--polity-page-nav-height");
  return (
    <div ref={bar} className={proposal ? "story-nav draft-bar" : "story-nav"}>
      <AppButton className="go-back" onClick={nav.returnToFeed}>
        <ArrowLeft />
        <Trans>Back</Trans>
      </AppButton>
      <span className="reading-credit">
        {canDiscard ? (
          <Trans>Draft kept until reload</Trans>
        ) : (
          <ReadingCredit edition={edition} />
        )}
      </span>
      {canDiscard && (
        <AppButton
          className="discard-proposal"
          onClick={() => nav.show("discardDraft")}
          aria-haspopup="dialog"
        >
          <Trash2 />
          <Trans>Discard draft</Trans>
        </AppButton>
      )}
      {discussion && (
        <AppButton className="jump-discussion" onClick={jumpToDiscussion}>
          {nav.page === "post" ? (
            <Trans>Replies</Trans>
          ) : (
            <Trans>Discussion</Trans>
          )}
          <ArrowDown />
        </AppButton>
      )}
    </div>
  );
}
