import { useState } from "react";
import type { PostDraft } from "../model/posts";
import { measurePost } from "../model/writing";

// Choosing the article editor is an explicit action. Keep its submit label
// and validation in sync even before the first keystroke in the headline.
export function usePostFormat({
  title,
  body,
}: Pick<PostDraft, "title" | "body">) {
  const [addingTitle, setAddingTitle] = useState(Boolean(title));
  const titleVisible = addingTitle || Boolean(title);
  const limits = measurePost({ title, body });
  return {
    titleVisible,
    setAddingTitle,
    limits,
    ready: limits.ready && (!titleVisible || Boolean(title.trim())),
  };
}
