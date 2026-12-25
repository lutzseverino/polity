import type { RecordActivity } from "../model/activity";
import { useId, useRef, useState } from "react";
import { useLingui } from "@lingui/react/macro";
import { measureReply } from "../model/writing";
import { useEditDrafts } from "./useEditDrafts";
import {
  amendReply,
  removeReply,
  restore,
  type Reply,
  type ReplyThread,
} from "../model/replies";

export type UndoAction = {
  message: string;
  restore: () => void;
  target: () => HTMLElement | null;
};

type Discussion<T extends ReplyThread> = {
  author: string;
  writerId: string;
  record: RecordActivity;
  change: (id: number, fn: (thread: T) => T) => void;
  offerUndo: (action: UndoAction) => void;
  kind: "post" | "motion";
};

export function useDiscussion<T extends ReplyThread>({
  author,
  writerId: profileId,
  record,
  change,
  offerUndo,
  kind,
}: Discussion<T>) {
  const { t } = useLingui();
  // An empty profile ID is shared by all anonymous readers. Only grant
  // editing access to guest replies created in this mounted discussion.
  const guestId = useId();
  const writerId = profileId || guestId;
  const nextId = useRef(1);
  const [drafts, setDrafts] = useState<
    Record<number, { text: string; parentId?: number }>
  >({});
  const canEdit = (entry: Reply) => entry.writerId === writerId;
  const edits = useEditDrafts<Reply>(
    kind === "motion" ? "story" : "post",
    `${kind}-reply`,
  );
  function forThread(thread: T & { id: number }) {
    const { id } = thread;
    const target = { kind, id };
    const reply = drafts[id]?.text ?? "";
    const parent = thread.replies.find(
      (entry) => entry.id === drafts[id]?.parentId,
    );
    function onReply(text: string) {
      setDrafts((old) => ({ ...old, [id]: { ...old[id], text } }));
    }
    function onRecipient(parentId?: number) {
      setDrafts((old) => ({
        ...old,
        [id]: { text: old[id]?.text ?? "", parentId },
      }));
    }
    function submit() {
      if (!measureReply(reply).ready) return;
      for (const existing of thread.replies)
        nextId.current = Math.max(
          nextId.current,
          existing.id + 1,
          (existing.parentId ?? 0) + 1,
        );
      const time = Date.now();
      // A browser history entry can survive a reload of the demo. Avoid
      // reassigning the previous session's targets to new comments.
      nextId.current = Math.max(time, nextId.current);
      const reference = parent ? { parentId: parent.id } : {};
      const entry = {
        id: nextId.current++,
        sessionOnly: true,
        author,
        writerId,
        createdAt: time,
        text: reply.trim(),
        ...reference,
      };
      record({
        type: "reply.create",
        thread: target,
        id: entry.id,
        text: entry.text,
        ...reference,
      });
      change(id, (current) => ({
        ...current,
        ...(kind === "motion" ? { lastReply: time } : {}),
        replies: [entry, ...current.replies],
      }));
      setDrafts((old) => ({ ...old, [id]: { text: "" } }));
    }
    function onEditReply(index: number, text: string) {
      const entry = thread.replies[index];
      if (!entry || !canEdit(entry) || !measureReply(text).ready) return;
      record({
        type: "reply.edit",
        thread: target,
        id: entry.id,
        text: text.trim(),
      });
      change(id, (current) => amendReply(current, entry.id, writerId, text));
      edits.discard(id);
    }
    function onDeleteReply(index: number) {
      const removed = thread.replies[index];
      if (!removed || !canEdit(removed)) return;
      nextId.current = Math.max(nextId.current, removed.id + 1);
      if (parent?.id === removed.id) onRecipient();
      if (edits.forItem(id).draft?.id === removed.id) edits.discard(id);
      record({ type: "reply.delete", thread: target, id: removed.id });
      change(id, (current) => removeReply(current, removed.id, writerId));
      offerUndo({
        message: t`Reply deleted`,
        target: () =>
          document.querySelector<HTMLElement>(
            `[data-reply-id="${removed.id}"]`,
          ),
        restore: () => {
          record({ type: "reply.restore", thread: target, id: removed.id });
          change(id, (current) => ({
            ...current,
            replies: restore(current.replies, removed),
          }));
        },
      });
    }
    return {
      reply,
      parent,
      canEdit,
      onRecipient,
      onReply,
      submit,
      replyEdits: edits.forItem(id),
      onEditReply,
      onDeleteReply,
    };
  }
  return {
    forThread,
    hasDraft: Object.values(drafts).some((draft) => !!draft.text),
    pendingEdit: edits.pendingEdit,
    clearEdits: edits.clear,
    discardThread(id: number) {
      edits.discard(id);
      setDrafts((old) => {
        const next = { ...old };
        delete next[id];
        return next;
      });
    },
    clear() {
      edits.clear();
      setDrafts({});
    },
  };
}
