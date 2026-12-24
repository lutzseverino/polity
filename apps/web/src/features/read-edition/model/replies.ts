import type { Sticker } from "./stickers";
import { measureReply } from "./writing";

export type Reply = {
  id: number;
  author: string;
  writerId?: string;
  text: string;
  sticker?: Sticker;
  parentId?: number;
  sessionOnly?: boolean;
  createdAt: number;
};
export type ReplyThread = { replies: Reply[] };

export function amendReply<T extends ReplyThread>(
  thread: T,
  id: number,
  writerId: string,
  text: string,
): T {
  if (!measureReply(text).ready) return thread;
  const trimmed = text.trim();
  return {
    ...thread,
    replies: thread.replies.map((r) =>
      r.id === id && r.writerId === writerId ? { ...r, text: trimmed } : r,
    ),
  };
}

export function removeReply<T extends ReplyThread>(
  thread: T,
  id: number,
  writerId: string,
): T {
  return {
    ...thread,
    replies: thread.replies.filter(
      (r) => r.id !== id || r.writerId !== writerId,
    ),
  };
}

export function restore<T extends { id: number }>(items: T[], removed: T): T[] {
  if (items.some((item) => item.id === removed.id)) return items;
  return [...items, removed].sort((a, b) => b.id - a.id);
}
