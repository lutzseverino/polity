import type { GroupCharter } from "./government";
import type { ActivityService } from "./activity";
import type { PersonalPost } from "./posts";
import {
  isMember,
  type MemberVote,
  type Reader,
  type Side,
  type Story,
} from "./ballot";
import { type MotionDraft } from "./proposal";

export type EditionData = {
  charters?: Readonly<Record<string, GroupCharter>>;
  stories: Story[];
  posts: PersonalPost[];
  profiles: Record<string, Reader>;
  name: string;
  player?: string;
  reservedNames?: string[];
};
// Only send individual ballots when the current reader belongs to the group.
// All other readers receive totals alone. The server must enforce this on
// every load and vote response, even when the UI hides the roll call.
export interface CommunityService extends MotionService, ActivityService {
  load(signal: AbortSignal): Promise<EditionData>;
}

// The service owns identity, motion IDs and the member result. An accepted
// vote can leave a motion open. A refusal resolves to null. A failed request
// rejects and can be retried. A live publish must check the group's open
// questions atomically with inserting the new ballot, even after a UI check.
export interface MotionService {
  vote(id: number, side: Side, signal: AbortSignal): Promise<MemberVote | null>;
  publish(draft: MotionDraft, signal: AbortSignal): Promise<Story | null>;
}

export function isGroupTaken(stories: Story[], group: string, name: string) {
  return stories.some(
    (story) =>
      story.group.toLowerCase() === group.toLowerCase() &&
      !(story.group === group && isMember(story, name)),
  );
}
