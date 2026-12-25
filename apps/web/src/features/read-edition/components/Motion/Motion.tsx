import { Plural, Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight, MessageCircle, Vote } from "lucide-react";
import type { ReactNode } from "react";
import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import type { Edition } from "../../hooks/useEdition";
import type { Story } from "../../model/ballot";
import { excerpt } from "../../model/excerpt";
import { EditionLink, type LinkNavigation } from "../EditionLink";
import { ReaderPoll } from "../ReaderPoll";
import { SaveButton } from "../SaveButton";
import { Tally } from "../Tally";

type MotionProps = {
  story: Story;
  nav: LinkNavigation;
  community: Pick<Edition["community"], "me" | "take" | "saveMotion">;
  eligible: boolean;
  onVote?: (id: number) => void;

  tieNote?: ReactNode;
  tools?: ReactNode;
} & (
  | { view: "group"; lead?: boolean }
  | {
      view: "feed" | "detail";
      headingId: string;
      onReply: () => void;
    }
);

export function Motion(props: MotionProps) {
  const { story, nav, community, view, tools } = props;
  const { t } = useLingui();
  const group = view === "group";
  const detail = view === "detail";
  const open = story.status === "Open";
  const anchorId = group
    ? `${open ? "proceeding" : "decision"}-${story.id}`
    : `headline-${story.id}`;
  const body =
    detail || (group && props.lead)
      ? story.body
      : excerpt(story.body, group ? 120 : 160);
  const saved = community.me.saved.includes(story.id);
  const reply = (
    <>
      <MessageCircle aria-hidden="true" />
      <Plural
        value={story.replies.length}
        _0="Reply"
        one="# reply"
        other="# replies"
      />
    </>
  );
  return (
    <>
      <div
        data-preview={detail ? undefined : "motion"}
        className={
          group ? "group-preview" : detail ? "expanded-lead" : "story-lead"
        }
      >
        <AppText
          as={group ? "h4" : detail ? "h1" : "h2"}
          variant={group ? "edition" : "editionSection"}
          id={group ? undefined : props.headingId}
          data-print={detail ? "headline" : undefined}
        >
          {detail ? (
            story.title
          ) : (
            <EditionLink
              data-preview-part={group ? undefined : "headline"}
              anchorId={anchorId}
              className={group ? "group-entry" : "headline"}
              nav={nav}
              page={open ? "story" : "decision"}
              id={story.id}
            >
              <span
                data-preview-part={group ? "headline" : undefined}
                className={group ? "group-entry-title" : undefined}
              >
                {story.title}
              </span>
            </EditionLink>
          )}
        </AppText>
        {!group && story.source && (
          <AppText as="small" variant="editionNote" className="credit">
            <Trans>Borrowed from {story.source}</Trans>
          </AppText>
        )}
        {story.body && (
          <AppText
            as="p"
            variant="edition"
            className={group ? "motion-argument" : undefined}
            data-preview-part={detail ? undefined : "lead"}
            data-print={detail ? "lead" : undefined}
          >
            {body}
            {view === "feed" && body !== story.body.trim() && (
              <>
                {" "}
                <span className="continue-reading" aria-hidden="true">
                  {open ? t`Read motion` : t`Read decision`}
                </span>
              </>
            )}
          </AppText>
        )}
      </div>
      <div className="election-strip">
        <Tally m={story} />
        {props.eligible ? (
          <MemberBallot
            story={story}
            nav={nav}
            view={view}
            headingId={group ? anchorId : props.headingId}
            onVote={props.onVote}
          />
        ) : (
          <ReaderPoll
            m={story}
            side={community.me.takes[story.id]}
            take={(side) => community.take(story, side)}
          />
        )}
      </div>
      {props.tieNote}
      <div className={group ? "floor-actions" : "actions"}>
        {!story.replies.length && nav.guestReply ? (
          <AppButton
            aria-haspopup="dialog"
            aria-describedby={anchorId}
            onClick={() => nav.guestReply?.("motion", story.id)}
          >
            {reply}
          </AppButton>
        ) : group ? (
          <EditionLink
            nav={nav}
            anchorId={`debate-${story.id}`}
            page="reply"
            id={story.id}
            className="debate"
            aria-describedby={anchorId}
          >
            {reply}
          </EditionLink>
        ) : (
          <AppButton
            id={`reply-${story.id}`}
            aria-describedby={props.headingId}
            onClick={props.onReply}
          >
            {reply}
          </AppButton>
        )}
        <SaveButton
          motionId={story.id}
          saved={saved}
          onSave={() => community.saveMotion(story.id)}
        />
        {tools}
      </div>
    </>
  );
}

function MemberBallot({
  story,
  nav,
  view,
  headingId,
  onVote,
}: Pick<MotionProps, "story" | "nav" | "view" | "onVote"> & {
  headingId: string;
}) {
  const { t } = useLingui();
  const group = view === "group";
  const open = story.status === "Open";
  if (story.vote) {
    const result = story.vote === "Aye" ? t`You voted aye` : t`You voted nay`;
    if (group) return <strong>{result}</strong>;
    return (
      <div
        className="member-result"
        id={view === "detail" && open ? `vote-${story.id}` : undefined}
        tabIndex={-1}
      >
        <b>{result}</b>
        {view === "feed" && (
          <EditionLink
            anchorId={`vote-${story.id}`}
            nav={nav}
            page={open ? "story" : "decision"}
            id={story.id}
          >
            {open ? t`View motion` : t`View decision`} <ArrowRight />
          </EditionLink>
        )}
      </div>
    );
  }
  if (!open)
    return group ? null : (
      <EditionLink nav={nav} page="decision" id={story.id}>
        <Trans>View decision</Trans> <ArrowRight />
      </EditionLink>
    );
  if (!onVote) return null;
  return (
    <AppButton
      id={group ? `open-ballot-${story.id}` : `vote-${story.id}`}
      className={group ? "outline" : "solid"}
      aria-haspopup="dialog"
      aria-describedby={headingId}
      onClick={() => onVote(story.id)}
    >
      {group && <Vote aria-hidden="true" />}
      <Trans>Cast your vote</Trans>
      {!group && <ArrowRight aria-hidden="true" />}
    </AppButton>
  );
}
