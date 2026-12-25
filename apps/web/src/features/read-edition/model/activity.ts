import type { PostDraft } from "./posts";
import type { Side } from "./ballot";

type Thread = { kind: "motion" | "post"; id: number };

// These are desired states, never toggles. The adapter maps new client IDs
// to durable IDs and scopes edits to the authenticated session.
type Activity =
  | {
      type: "opinion";
      id: number;
      side: Side | null;
      question: "motion" | "decision";
    }
  | { type: "save"; item: Thread; active: boolean }
  | { type: "like"; id: number; active: boolean }
  | { type: "membership.request"; groupId: string; active: boolean }
  | { type: "follow"; kind: "writer" | "group"; id: string; active: boolean }
  | { type: "post.create" | "post.edit"; id: number; draft: PostDraft }
  | { type: "post.delete" | "post.restore"; id: number }
  | {
      type: "reply.create" | "reply.edit";
      thread: Thread;
      parentId?: number;
      id: number;
      text: string;
    }
  | { type: "reply.delete" | "reply.restore"; thread: Thread; id: number };

export type RecordActivity = (activity: Activity) => void;
export type ActivityRequest = { key: string; activity: Activity };
export interface ActivityService {
  // Replaying the same key after a connection loss must be safe.
  record(request: ActivityRequest, signal: AbortSignal): Promise<void>;
}
