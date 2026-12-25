import { AppButton } from "@/components/app/AppButton";
import { Plural, Trans } from "@lingui/react/macro";

import { focusReplyComposer } from "../../hooks/focus";
import { replyTargets } from "../../hooks/replyTargets";
import { AppText } from "@/components/app/AppText";

import type { Reply } from "../../model/replies";
import { ReplyForm } from "../ReplyForm";
import { ReplyList, type ReplyActions } from "../ReplyList";

export type DiscussionProps = ReplyActions & {
  name: string;
  reply: string;
  parent?: Reply;
  onReply: (value: string) => void;
  onSubmit: () => void;
  onSignUp: (parentId?: number) => void;
};

export function Discussion({
  kind,
  replies,
  name,
  reply,
  parent,
  onRecipient,
  onReply,
  onSubmit,
  onSignUp,
  ...actions
}: DiscussionProps & { kind: "motion" | "post"; replies: readonly Reply[] }) {
  function selectRecipient(parentId?: number) {
    if (!name) {
      onSignUp(parentId);
      return;
    }
    onRecipient(parentId);
    focusReplyComposer(kind);
  }

  return (
    <section className="story-discussion" aria-labelledby="discussion-heading">
      <div className="story-discussion-title" data-print="rule">
        <AppText
          as="h2"
          tabIndex={-1}
          id="discussion-heading"
          variant="editionSection"
        >
          {kind === "motion" ? (
            <Trans>Discussion</Trans>
          ) : (
            <Trans>Replies</Trans>
          )}
        </AppText>
        <AppText as="small" variant="editionNote">
          <Plural
            value={replies.length}
            one="# public reply"
            other="# public replies"
          />
        </AppText>
      </div>
      {actions.linkedReplyId !== undefined &&
        !replies.some((entry) => entry.id === actions.linkedReplyId) && (
          <AppText
            as="p"
            variant="edition"
            id="unavailable-reply"
            role="status"
            tabIndex={-1}
          >
            <Trans>This reply is no longer available.</Trans>
          </AppText>
        )}
      {name ? (
        <ReplyForm
          kind={kind}
          name={name}
          draft={reply}
          parent={parent}
          onClearRecipient={() => selectRecipient()}
          onChange={onReply}
          onSubmit={onSubmit}
        />
      ) : (
        <AppButton
          id={replyTargets[kind].composer}
          className="outline reply-signup"
          aria-haspopup="dialog"
          onClick={() => onSignUp()}
        >
          <Trans>Sign up to reply</Trans>
        </AppButton>
      )}
      <ReplyList
        onRecipient={selectRecipient}
        kind={kind}
        replies={replies}
        {...actions}
      />
    </section>
  );
}
