import { OfficeDuties } from "./OfficeDuties";
import type { GroupCharter } from "../model/government";
import { useMotionLabels } from "./useMotionLabels";
import { EditionLink, type LinkNavigation } from "./EditionLink";
import { Plural, Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight, Feather, Share2 } from "lucide-react";

import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import type { Side, Story } from "../model/ballot";
import { FiledMotion } from "./FiledMotion";
import { ReaderPoll } from "./ReaderPoll";
import { SaveButton } from "./SaveButton";

type DecisionPageProps = Readonly<{
  story: Story;
  charter?: GroupCharter;
  saved: boolean;
  onSave: () => void;
  member: boolean;
  elector: boolean;
  side?: Side;
  onTake: (side: Side) => void;

  nav: LinkNavigation;
  onWrite: () => void;
  onClipping: () => void;
}>;

export function DecisionPage({
  story,
  charter,
  saved,
  onSave,
  member,
  elector,
  side,
  onTake,
  nav,
  onWrite,
  onClipping,
}: DecisionPageProps) {
  const { t } = useLingui();
  const hasReplies = story.replies.length > 0;
  const labels = useMotionLabels();
  return (
    <section
      className="edition-decision"
      aria-label={t`Decision actions and discussion`}
    >
      <FiledMotion story={story} nav={nav} />
      <div className="decision-response" data-print="response">
        {member && !!story.ballots?.length && (
          <details className="member-roll">
            <summary>
              <Trans>Roll call · Members only</Trans>
            </summary>
            <AppText as="small" variant="editionNote">
              <Trans>Individual votes stay out of shared results.</Trans>
            </AppText>
            <ul>
              {story.ballots.map((ballot) => (
                <li key={ballot.name}>
                  <span>{ballot.name}</span>
                  <b>{labels.side[ballot.side]}</b>
                </li>
              ))}
            </ul>
          </details>
        )}
        {!hasReplies && nav.guestReply ? (
          <AppButton
            className="decision-discussion"
            onClick={() => nav.guestReply?.("motion", story.id)}
            aria-haspopup="dialog"
          >
            <Trans>Sign up to reply</Trans>
          </AppButton>
        ) : (
          <EditionLink
            className="decision-discussion"
            nav={nav}
            page="reply"
            id={story.id}
          >
            <span>
              {hasReplies ? (
                <Trans>Open discussion</Trans>
              ) : (
                <Trans>Reply</Trans>
              )}
              <AppText variant="editionNote" as="small">
                <Plural
                  value={story.replies.length}
                  _0="Be the first to reply"
                  one="# public reply"
                  other="# public replies"
                />
              </AppText>
            </span>
            <ArrowRight />
          </EditionLink>
        )}
        <OfficeDuties story={story} charter={charter} nav={nav} />
      </div>
      <div className="decision-controls">
        {!elector && <ReaderPoll m={story} side={side} take={onTake} />}
        {elector && story.vote && (
          <AppText variant="edition" className="decision-member">
            <Trans>
              You voted <b>{labels.side[story.vote]}</b>.
            </Trans>
          </AppText>
        )}
        <div
          className="decision-actions"
          role="group"
          aria-label={t`Decision actions`}
        >
          <SaveButton motionId={story.id} saved={saved} onSave={onSave} />
          {(member || story.shareable) && (
            <AppButton
              onClick={onClipping}
              aria-label={t`Share result`}
              aria-haspopup="dialog"
            >
              <Share2 aria-hidden="true" />
              <Trans>Share</Trans>
            </AppButton>
          )}
          <AppButton
            onClick={onWrite}
            aria-label={t`Write a post about this decision`}
            aria-haspopup="dialog"
          >
            <Feather aria-hidden="true" />
            <Trans>Write a post</Trans>
          </AppButton>
        </div>
      </div>
    </section>
  );
}
