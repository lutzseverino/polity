import type { PersonalPost } from "../model/posts";

const folds = ["fold-right", "fold-left", "fold-centre"];

// A writer has the same stationery before and after the post gets an ID.
export function foldFor(writerId: string) {
  return folds[(writerId.charCodeAt(0) || 0) % folds.length];
}

export function noteStyle({
  title,
  writerId,
}: Pick<PersonalPost, "title" | "writerId">) {
  return title.trim() ? "" : "paper-note " + foldFor(writerId);
}
