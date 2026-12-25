import { Letterhead } from "../Letterhead";
import { Trans, useLingui } from "@lingui/react/macro";
import { Heading, X } from "lucide-react";
import { useId, useRef } from "react";

import { AppButton } from "@/components/app/AppButton";
import { MotionReference } from "../MotionReference";
import { AppTextarea } from "@/components/app/AppTextarea";

import type { PostDraft } from "../../model/posts";
import type { Story } from "../../model/ballot";
import type { usePostFormat } from "../../hooks/usePostFormat";
import { focusEditor } from "../../hooks/focus";
import { foldFor } from "../noteStyle";
import { WritingLimit } from "../WritingLimit";

export function PostFields({
  writerId,
  body,
  format: { limits, titleVisible, setAddingTitle },
  title,
  linked,
  groupId,
  stories,
  onChange,
  editTarget,
}: PostDraft & {
  writerId: string;
  format: ReturnType<typeof usePostFormat>;
  stories: Story[];
  onChange: (draft: PostDraft) => void;
  editTarget?: string;
}) {
  const { t } = useLingui();

  const id = useId();
  const choices = groupId
    ? stories.filter((s) => s.groupId === groupId)
    : stories;
  const bodyId = editTarget ?? id + "-body";
  const titleField = useRef<HTMLTextAreaElement>(null);
  return (
    <>
      <div className={titleVisible ? "article-draft" : "note-draft"}>
        {titleVisible && (
          <div className="backchat-title-field">
            <label className="sr-only" htmlFor={id + "-title"}>
              <Trans>Article title</Trans>
            </label>
            <AppTextarea
              data-edition-field=""
              rows={1}
              id={id + "-title"}
              ref={titleField}
              value={title}
              aria-invalid={limits.title.excess > 0}
              aria-describedby={id + "-title-length"}
              required
              placeholder={t`Headline`}
              onChange={(event) =>
                onChange({
                  body,
                  linked,
                  groupId,
                  title: event.target.value.replace(/\r?\n/g, " "),
                })
              }
            />
            <div className={limits.title.length < 80 ? "sr-only" : undefined}>
              <WritingLimit id={id + "-title-length"} count={limits.title} />
            </div>
          </div>
        )}
        <div
          className={`backchat-body ${foldFor(writerId)}`}
          data-note={titleVisible ? undefined : ""}
        >
          {!titleVisible && <Letterhead />}
          <AppTextarea
            data-edition-field={titleVisible ? "" : undefined}
            className={titleVisible ? undefined : "ruled-field"}
            ref={editTarget ? focusEditor : undefined}
            data-first=""
            data-limit={limits.body.limit}
            required
            id={bodyId}
            aria-invalid={limits.body.excess > 0}
            value={body}
            aria-describedby={id + "-body-length"}
            placeholder={
              titleVisible
                ? t`Start writing…`
                : linked !== undefined
                  ? t`Add a comment to publish…`
                  : t`What’s on your mind?`
            }
            onChange={(event) =>
              onChange({ title, linked, groupId, body: event.target.value })
            }
          />
        </div>
      </div>
      <div className="post-tools">
        <label className="sr-only" htmlFor={bodyId}>
          {titleVisible ? t`Your article` : t`Your post`}
        </label>
        {(choices.length > 0 || linked !== undefined) && (
          <MotionReference
            stories={choices}
            linked={linked}
            onChange={(next) =>
              onChange({ body, title, groupId, linked: next })
            }
          />
        )}
        {!title && (
          <AppButton
            type="button"
            aria-expanded={titleVisible}
            onClick={() => {
              setAddingTitle(!titleVisible);
              if (!titleVisible)
                requestAnimationFrame(() => titleField.current?.focus());
            }}
          >
            {titleVisible ? (
              <>
                <X aria-hidden="true" />
                <span>
                  <Trans>Hide title</Trans>
                </span>
              </>
            ) : (
              <>
                <Heading aria-hidden="true" />
                <Trans>Write an article</Trans>
              </>
            )}
          </AppButton>
        )}
        <div className={limits.body.length < 4500 ? "sr-only" : undefined}>
          <WritingLimit id={id + "-body-length"} count={limits.body} />
        </div>
      </div>
    </>
  );
}
