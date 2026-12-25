import { Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight } from "lucide-react";
import { useId } from "react";

import { AppButton } from "@/components/app/AppButton";
import {
  AppNativeSelect,
  AppNativeSelectOption,
} from "@/components/app/AppNativeSelect";
import { AppText } from "@/components/app/AppText";

import { useDialogViewport } from "../hooks/useDialogViewport";
import type { PostDraft } from "../model/posts";
import type { Story } from "../model/ballot";
import { usePostFormat } from "../hooks/usePostFormat";
import { PostFields } from "./PostFields";

type PostEditorProps = Readonly<
  PostDraft & {
    name: string;
    writerId: string;
    stories: Story[];
    onChange: (draft: PostDraft) => void;
    onPublish: (group?: string) => void;
  }
>;

export function PostEditor({
  body,
  title,
  linked,
  groupId,
  name,
  writerId,
  stories,
  onChange,
  onPublish,
}: PostEditorProps) {
  const { t, i18n } = useLingui();
  const id = useId();
  const desk = useDialogViewport<HTMLDivElement>();

  const groups = new Map(stories.map((story) => [story.groupId, story.group]));
  const options = [...groups].sort(([, a], [, b]) =>
    a.localeCompare(b, i18n.locale),
  );
  const group = groupId === undefined ? undefined : groups.get(groupId);
  const attachment = stories.find((story) => story.id === linked);
  const format = usePostFormat({ title, body });
  const ready =
    format.ready &&
    (groupId === undefined || group !== undefined) &&
    (linked === undefined ||
      (attachment && (!groupId || attachment.groupId === groupId)));

  return (
    <div className="backchat-desk" ref={desk}>
      <form
        className="backchat-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (ready) onPublish(group);
        }}
      >
        <AppText as="h2" variant="editionSection">
          <Trans>Write a post</Trans>
        </AppText>
        <AppText as="p" variant="edition" className="sr-only">
          <Trans>Write a note, or add a title to publish an article.</Trans>
        </AppText>
        <div className="post-destination">
          <label htmlFor={id + "-destination"}>
            <Trans>Post to</Trans>
          </label>
          <AppNativeSelect
            className="edition-choice"
            id={id + "-destination"}
            value={groupId ?? ""}
            onChange={(event) =>
              onChange({
                body,
                title,
                linked,
                groupId: event.target.value || undefined,
              })
            }
            aria-describedby={
              linked !== undefined ? id + "-attachment" : undefined
            }
          >
            <AppNativeSelectOption value="">{t`Your profile`}</AppNativeSelectOption>
            {groupId !== undefined && !group && (
              <AppNativeSelectOption
                value={groupId}
                disabled
              >{t`Group unavailable`}</AppNativeSelectOption>
            )}
            {options.map(([value, label]) => (
              <AppNativeSelectOption
                key={value}
                value={value}
                disabled={linked !== undefined && value !== attachment?.groupId}
              >
                {label}
              </AppNativeSelectOption>
            ))}
          </AppNativeSelect>
          {linked !== undefined && (
            <AppText as="small" variant="editionNote" id={id + "-attachment"}>
              {attachment
                ? t`Remove the motion to choose another group.`
                : t`Remove the unavailable motion to publish.`}
            </AppText>
          )}
        </div>
        <PostFields
          writerId={writerId}
          format={format}
          body={body}
          title={title}
          linked={linked}
          groupId={groupId}
          stories={stories}
          onChange={onChange}
        />
        <div className="backchat-publish">
          <AppText as="p" variant="edition" id={id + "-byline"}>
            {group ? (
              <Trans>
                Public in <strong>{group}</strong> as {name} until reload.
              </Trans>
            ) : (
              <Trans>
                Public as <strong>{name}</strong> until reload.
              </Trans>
            )}
          </AppText>
          <AppButton
            type="submit"
            className="solid"
            disabled={!ready}
            aria-describedby={id + "-byline"}
          >
            {format.titleVisible ? t`Publish article` : t`Publish post`}{" "}
            <ArrowRight aria-hidden="true" />
          </AppButton>
        </div>
      </form>
    </div>
  );
}
