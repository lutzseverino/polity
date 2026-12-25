import { Trans, useLingui } from "@lingui/react/macro";

import { replyTargets } from "../../hooks/replyTargets";
import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import { AppTextarea } from "@/components/app/AppTextarea";

import { X } from "lucide-react";
import { useReplyViewport } from "../../hooks/useWritingViewport";
import type { Reply } from "../../model/replies";
import { measureReply } from "../../model/writing";
import { focusEditor } from "../../hooks/focus";
import { Avatar } from "../Avatar";
import { WritingLimit } from "../WritingLimit";
import { WritingForm } from "../WritingForm";

type ReplyFormProps = {
  draft: string;
  onChange: (draft: string) => void;
} & (
  | {
      kind: "motion" | "post";
      name: string;
      parent?: Reply;
      onClearRecipient: () => void;
      onSubmit: () => void;
    }
  | {
      kind: "edit";
      target: string;
      text: string;
      onSave: (text: string) => void;
      onCancel: () => void;
    }
);

export function ReplyForm(props: ReplyFormProps) {
  const { t } = useLingui();
  const { draft, kind, onChange } = props;
  const editing = kind === "edit";
  const id = editing ? props.target : replyTargets[kind].composer;
  const replyViewport = useReplyViewport();
  const byline = editing ? "" : props.name || t`Guest`;
  const parent = editing ? undefined : props.parent;
  const count = measureReply(draft);
  const ready = count.ready && (!editing || draft.trim() !== props.text);
  return (
    <WritingForm
      className="story-letter"
      data-print="letter"
      dirty={editing && draft !== props.text}
      onDiscard={editing ? props.onCancel : undefined}
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        if (editing) props.onSave(draft.trim());
        else props.onSubmit();
      }}
    >
      {!editing && <Avatar name={byline} />}
      <div className={editing ? "reply-identity" : "sr-only"}>
        <label htmlFor={id}>
          {editing ? (
            <Trans>Edit reply</Trans>
          ) : (
            <Trans>Reply as {byline}</Trans>
          )}
        </label>
        {!editing && (
          <AppText as="small" variant="editionNote" id={id + "-audience"}>
            <Trans>Public in this demo.</Trans>
          </AppText>
        )}
      </div>
      {!editing && parent && (
        <div className="reply-recipient">
          <span id={id + "-recipient"}>
            <Trans>Replying to {parent.author}</Trans>
            <span className="reply-excerpt">{parent.text}</span>
          </span>
          <AppButton
            type="button"
            aria-label={t`Clear reply recipient`}
            onClick={props.onClearRecipient}
          >
            <X aria-hidden="true" />
          </AppButton>
        </div>
      )}
      <AppTextarea
        data-edition-field=""
        id={id}
        {...replyViewport}
        ref={editing ? focusEditor : undefined}
        data-limit={count.limit}
        required
        rows={editing ? 2 : 1}
        placeholder={editing ? undefined : t`What’s your take?`}
        aria-describedby={
          editing
            ? id + "-length"
            : (parent ? id + "-recipient " : "") +
              id +
              "-audience " +
              id +
              "-length"
        }
        aria-invalid={count.excess > 0}
        value={draft}
        onChange={(event) => onChange(event.target.value)}
      />
      <div className="story-letter-actions">
        <WritingLimit id={id + "-length"} count={count} />
        {editing && (
          <AppButton type="reset">
            <Trans>Cancel</Trans>
          </AppButton>
        )}
        <AppButton
          type="submit"
          disabled={!ready}
          aria-label={editing ? undefined : t`Post reply`}
        >
          {editing ? <Trans>Save changes</Trans> : <Trans>Reply</Trans>}
        </AppButton>
      </div>
    </WritingForm>
  );
}
