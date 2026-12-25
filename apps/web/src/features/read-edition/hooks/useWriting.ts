import type { RecordActivity } from "../model/activity";
import { useRef, useState } from "react";
import { useLingui } from "@lingui/react/macro";
import {
  emptyPost,
  nextPost,
  postDraft,
  type PersonalPost,
  type PostDraft,
} from "../model/posts";
import { measurePost } from "../model/writing";
import { restore } from "../model/replies";
import { useEditDrafts } from "./useEditDrafts";
import { useDiscussion, type UndoAction } from "./useDiscussion";

export function useWriting(
  initial: PersonalPost[],
  record: RecordActivity,
  author: string,
  writerId: string,
  offerUndo: (action: UndoAction) => void,
) {
  const { t } = useLingui();
  const [posts, setPosts] = useState(initial);
  const nextId = useRef(initial.reduce((top, p) => Math.max(top, p.id), 0) + 1);
  const [draftPost, editPost] = useState<PostDraft>(emptyPost);
  const edits = useEditDrafts<PostDraft>("post", "post");
  function change(id: number, fn: (post: PersonalPost) => PersonalPost) {
    setPosts((all) => all.map((p) => (p.id === id ? fn(p) : p)));
  }
  const discussion = useDiscussion({
    kind: "post",
    writerId,
    record,
    author,
    change,
    offerUndo,
  });
  function publishPost() {
    const post = nextPost(writerId, draftPost, author, nextId.current);
    if (!post) return;
    nextId.current++;
    record({
      type: "post.create",
      id: post.id,
      draft: postDraft(post),
    });
    setPosts((old) => [post, ...old]);
    editPost(emptyPost);
    return post;
  }
  function revisePost(id: number, changes: PostDraft) {
    if (!measurePost(changes).ready) return;
    if (!posts.some((p) => p.id === id && p.writerId === writerId)) return;
    record({ type: "post.edit", id, draft: changes });
    edits.discard(id);
    change(id, (post) =>
      post.writerId === writerId ? { ...post, ...changes } : post,
    );
  }
  function deletePost(post: PersonalPost) {
    if (post.writerId !== writerId) return;
    record({ type: "post.delete", id: post.id });
    edits.discard(post.id);
    discussion.discardThread(post.id);
    setPosts((all) => all.filter((p) => p.id !== post.id));
    offerUndo({
      message: post.replies.length
        ? t`Post and replies deleted`
        : t`Post deleted`,
      target: () => document.getElementById(`backchat-post-${post.id}`),
      restore: () => {
        record({ type: "post.restore", id: post.id });
        setPosts((all) => restore(all, post));
      },
    });
  }
  return {
    posts,
    replacePosts: (items: PersonalPost[]) => {
      nextId.current = items.reduce(
        (next, item) => Math.max(next, item.id + 1),
        nextId.current,
      );
      setPosts(items);
    },
    draftPost,
    editPost,
    publishPost,
    postEdits: edits.forItem,
    pendingEdit: edits.pendingEdit,
    revisePost,
    deletePost,
    discussion,
    hasDraft: Boolean(
      draftPost.title || draftPost.body || draftPost.linked !== undefined,
    ),
    adjustLikes: (id: number, delta: number) =>
      change(id, (p) => ({ ...p, likes: p.likes + delta })),
    clearEdits() {
      edits.clear();
      discussion.clearEdits();
    },
    clearDrafts() {
      edits.clear();
      editPost(emptyPost);
      discussion.clear();
    },
  };
}
