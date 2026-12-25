import { Post, type PostInteractions } from "./Post";
import { Trans, useLingui } from "@lingui/react/macro";
import { Pencil, Trash2 } from "lucide-react";
import { useRef } from "react";

import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";

import type { EditDraft } from "../hooks/useEditDrafts";

import { postDraft, type PersonalPost, type PostDraft } from "../model/posts";
import type { Story } from "../model/ballot";
import { usePostFormat } from "../hooks/usePostFormat";
import type { WriterActions } from "./FollowAuthor";

import { type LinkNavigation } from "./EditionLink";
import { PostFields } from "./PostFields";

import { WritingForm } from "./WritingForm";

export type PostActions = PostInteractions &
  Readonly<{
    stories: Story[];
    postEdits: (id: number) => EditDraft<PostDraft>;
    onRevise: (id: number, changes: PostDraft) => void;
  }>;

function changed(post: PersonalPost, draft: PostDraft) {
  return (
    draft.title !== post.title ||
    draft.body !== post.body ||
    draft.linked !== post.linked
  );
}

function PostEdit({
  post,
  draft,
  target,
  onChange,
  stories,
  onCancel,
  onSave,
}: {
  post: PersonalPost;
  draft: PostDraft;
  target: string;
  onChange: (draft: PostDraft) => void;
  stories: Story[];
  onCancel: () => void;
  onSave: (changes: PostDraft) => void;
}) {
  const { t } = useLingui();
  const trimmed = {
    ...draft,
    title: draft.title.trim(),
    body: draft.body.trim(),
  };
  const format = usePostFormat(draft);
  const ready = format.ready && changed(post, trimmed);
  return (
    <WritingForm
      className="backchat-form backchat-edit"
      aria-label={t`Edit post`}
      dirty={changed(post, draft)}
      onDiscard={onCancel}
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) onSave(trimmed);
      }}
    >
      <AppText as="h2" variant="editionSection" className="sr-only">
        <Trans>Edit your post</Trans>
      </AppText>
      <PostFields
        writerId={post.writerId}
        format={format}
        {...draft}
        stories={stories}
        onChange={onChange}
        editTarget={target}
      />
      <div className="backchat-publish">
        <AppButton type="reset">
          <Trans>Cancel</Trans>
        </AppButton>
        <AppButton type="submit" className="solid" disabled={!ready}>
          <Trans>Save changes</Trans>
        </AppButton>
      </div>
    </WritingForm>
  );
}

export function EditablePost({
  post,
  nav,
  view,
  writer,
  editable,
  stories,
  postEdits,
  onRevise,
  onDelete,
  ...interactions
}: PostActions & {
  post: PersonalPost;
  nav: LinkNavigation;
  view: "author" | "detail" | "feed";
  writer: WriterActions;
  editable: boolean;
  onDelete: () => void;
}) {
  const { t } = useLingui();
  const { draft, target, edit, cancel } = postEdits(post.id);
  const editButton = useRef<HTMLButtonElement>(null);

  function focusEdit() {
    requestAnimationFrame(() => editButton.current?.focus());
  }

  if (draft && editable)
    return (
      <section
        className="backchat-post"
        id={`backchat-post-${post.id}`}
        tabIndex={-1}
      >
        <PostEdit
          post={post}
          stories={stories}
          draft={draft}
          target={target}
          onChange={(next) => edit(next, changed(post, next))}
          onCancel={() => {
            cancel();
            focusEdit();
          }}
          onSave={(changes) => {
            onRevise(post.id, changes);
            focusEdit();
          }}
        />
      </section>
    );

  return (
    <Post
      post={post}
      nav={nav}
      view={view}
      writer={writer}
      stories={stories}
      {...interactions}
      tools={
        editable && (
          <div className="backchat-tools">
            <AppButton
              ref={editButton}
              aria-label={t`Edit post`}
              onClick={() => edit(postDraft(post), false)}
            >
              <Pencil aria-hidden="true" />
              <Trans>Edit</Trans>
            </AppButton>
            <AppButton aria-label={t`Delete post`} onClick={onDelete}>
              <Trash2 aria-hidden="true" />
              <Trans>Delete</Trans>
            </AppButton>
          </div>
        )
      }
    />
  );
}
