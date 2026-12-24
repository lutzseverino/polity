import { Trans, useLingui } from "@lingui/react/macro";

import { Reply as ReplyIcon } from "lucide-react";
import { replyTargets } from "../hooks/replyTargets";
import { RelativeTime } from "./RelativeTime";
import { EditionLink, type LinkNavigation } from "./EditionLink";
import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";

import type { EditDraft } from "../hooks/useEditDrafts";
import type { Reply } from "../model/replies";
import { Avatar } from "./Avatar";
import { ReplyForm } from "./ReplyForm";
import { ReactionSticker } from "./ReactionSticker";

export type ReplyActions = Readonly<{
  linkedReplyId?: number;
  threadId: number;
  replyEdits: EditDraft<Reply>;
  nav: LinkNavigation;
  hasByline: (writerId: string) => boolean;
  onRecipient: (parentId?: number) => void;
  canEdit: (entry: Reply) => boolean;
  onEditReply: (index: number, text: string) => void;
  onDeleteReply: (index: number) => void;
}>;

export function ReplyList({
  replies,
  threadId,
  linkedReplyId,
  kind,
  nav,
  hasByline,
  onRecipient,
  canEdit,
  replyEdits,
  onEditReply,
  onDeleteReply,
}: ReplyActions & { replies: readonly Reply[]; kind: "motion" | "post" }) {
  const { t } = useLingui();
  const indices = new Map(replies.map((reply, index) => [reply.id, index]));
  const { draft, target, edit, cancel } = replyEdits;
  const { composer: composerId, latest: latestId } = replyTargets[kind];
  const replyId = (index: number) =>
    index === 0 ? latestId : `${kind}-reply-${index}`;

  function focusEdit(index: number) {
    requestAnimationFrame(() =>
      document.getElementById(`edit-${replyId(index)}`)?.focus(),
    );
  }

  function remove(index: number) {
    onDeleteReply(index);
    const next = Math.min(index, replies.length - 2);
    requestAnimationFrame(() =>
      document.getElementById(next < 0 ? composerId : replyId(next))?.focus(),
    );
  }

  return (
    <div
      role="list"
      aria-label={kind === "motion" ? t`Reader replies` : t`Post replies`}
      className="story-letters"
    >
      {replies.map((entry, index) => {
        const id = replyId(index);
        const linked = linkedReplyId === entry.id;
        const editable = canEdit(entry);
        const parentIndex =
          entry.parentId === undefined
            ? undefined
            : indices.get(entry.parentId);
        return (
          <div
            className="story-reply"
            aria-current={linked || undefined}
            data-print="letter"
            data-comment={entry.id}
            role="listitem"
            key={entry.id}
          >
            <Avatar name={entry.author} />
            {editable && draft?.id === entry.id ? (
              <ReplyForm
                kind="edit"
                text={entry.text}
                draft={draft.text}
                target={target}
                onChange={(text) =>
                  edit({ ...entry, text }, text !== entry.text)
                }
                onCancel={() => {
                  cancel();
                  focusEdit(index);
                }}
                onSave={(text) => {
                  onEditReply(index, text);
                  focusEdit(index);
                }}
              />
            ) : (
              <>
                <div className="reply-meta">
                  {entry.writerId && hasByline(entry.writerId) ? (
                    <EditionLink
                      nav={nav}
                      page="author"
                      id={entry.writerId}
                      className="reply-author"
                      anchorId={`reply-author-${entry.id}`}
                    >
                      {entry.author}{" "}
                      <span className="sr-only">
                        <Trans>View posts</Trans>
                      </span>
                    </EditionLink>
                  ) : (
                    <b>{entry.author}</b>
                  )}
                  <RelativeTime createdAt={entry.createdAt} />
                  {linked && (
                    <span className="linked-reply" id={id + "-marker"}>
                      <Trans>Linked reply</Trans>
                    </span>
                  )}
                </div>
                {entry.parentId !== undefined &&
                  (parentIndex === undefined ? (
                    <span className="reply-missing">
                      <Trans>Original reply deleted</Trans>
                    </span>
                  ) : (
                    <EditionLink
                      nav={nav}
                      page={kind === "motion" ? "reply" : "post"}
                      id={threadId}
                      anchorId={`quote-${kind}-${entry.id}`}
                      className="reply-context"
                      replyId={entry.parentId}
                    >
                      <ReplyIcon aria-hidden="true" />
                      <span>
                        <Trans>Replying to {replies[parentIndex].author}</Trans>
                        <span className="reply-excerpt">
                          {" "}
                          {replies[parentIndex].text}
                        </span>
                      </span>
                    </EditionLink>
                  ))}
                <AppText
                  variant="edition"
                  id={id}
                  data-reply-id={entry.id}
                  aria-describedby={linked ? id + "-marker" : undefined}
                  tabIndex={-1}
                >
                  {entry.sticker ? (
                    <ReactionSticker sticker={entry.sticker} />
                  ) : (
                    entry.text
                  )}
                </AppText>
                <div className="story-reply-actions">
                  <AppButton
                    type="button"
                    aria-label={t`Reply to ${entry.author}`}
                    aria-describedby={id}
                    onClick={() => onRecipient(entry.id)}
                  >
                    <ReplyIcon aria-hidden="true" />
                    <Trans>Reply</Trans>
                  </AppButton>
                  {editable && (
                    <>
                      <AppButton
                        type="button"
                        id={`edit-${id}`}
                        aria-describedby={id}
                        disabled={Boolean(draft)}
                        onClick={() => edit(entry, false)}
                      >
                        <Trans>Edit reply</Trans>
                      </AppButton>
                      <AppButton
                        type="button"
                        className="delete-reply"
                        aria-describedby={id}
                        disabled={Boolean(draft)}
                        onClick={() => remove(index)}
                      >
                        <Trans>Delete reply</Trans>
                      </AppButton>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        );
      })}
      {!replies.length && (
        <AppText variant="edition" role="listitem">
          <Trans>Be the first to reply.</Trans>
        </AppText>
      )}
    </div>
  );
}
