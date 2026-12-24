import { tally, type Ballot, type Motion, type Side } from "./motions";

export type { Side } from "./motions";

export type Story = Motion & {
  shareable?: boolean;
  decisionShareable?: boolean;
  lastReply?: number;
  vote?: Side;
  source?: string;
};
export type Reader = {
  id: string;
  requests: string[];
  demoVotes?: Record<number, Side>;
  saved: number[];
  savedPosts: number[];
  authors: string[];
  liked: number[];
  following: string[];
  takes: Record<number, Side | undefined>;
};
export const blank = (id = ""): Reader => ({
  id,
  requests: [],
  saved: [],
  savedPosts: [],
  authors: [],
  liked: [],
  following: [],
  takes: {},
});

export function isCastingVote(story: Story) {
  return (
    story.status === "Open" &&
    !story.vote &&
    story.yes === story.no &&
    story.yes + story.no === story.seats - 1
  );
}
export function isMember(story: Story, name: string) {
  return !!name && !!story.members?.includes(name);
}

function votingRoll(story: Story) {
  // Only legacy friend groups use membership itself as the roll. A
  // procedure needs its own snapshot, even for an active-member vote.
  return story.electors ?? (story.electorate ? [] : (story.members ?? []));
}

export function isElector(story: Story, name: string) {
  return !!name && votingRoll(story).includes(name);
}

export function voteDue(story: Story, viewer: string) {
  return story.status === "Open" && !story.vote && isElector(story, viewer);
}

// Keep the editorial order for equal or unavailable deadlines.
export function pendingBallots(stories: Story[], viewer: string) {
  return stories
    .filter((story) => voteDue(story, viewer))
    .sort(
      (a, b) =>
        (a.closesAt ?? Number.MAX_SAFE_INTEGER) -
        (b.closesAt ?? Number.MAX_SAFE_INTEGER),
    );
}

export function ballotsFirst(stories: Story[], viewer: string) {
  const due = pendingBallots(stories, viewer);
  if (!due.length) return stories;
  const waiting = new Set(due);
  return [...due, ...stories.filter((story) => !waiting.has(story))];
}

function simulatedVote(id: number, index: number): Side {
  if (index % 2 === 0) return id % 3 === 0 ? "Nay" : "Aye";
  return id % 4 === 0 ? "Aye" : "Nay";
}

type RecordedVote = {
  yes: number;
  no: number;
  vote: Side;
  ballots: Ballot[];
};
export type MemberDecision = RecordedVote & { status: "Passed" | "Rejected" };
export type MemberVote = MemberDecision | (RecordedVote & { status: "Open" });

export function resultOf({ yes, no }: Pick<Story, "yes" | "no">) {
  return yes > no ? "Passed" : "Rejected";
}

export function deadlineReached(story: Story, now: number) {
  return (
    story.status === "Open" &&
    story.closesAt !== undefined &&
    story.closesAt <= now
  );
}

// The sample election belongs only to this edition. A live result is certified by the service.
export function decide(
  motion: Story,
  profiles: Record<string, Reader>,
  vote: Side,
  voter: string,
): MemberDecision | null {
  const { ballots = [] } = motion;
  const members = votingRoll(motion);
  const voted = new Set(ballots.map(({ name }) => name));
  if (
    !isElector(motion, voter) ||
    !Object.hasOwn(profiles, voter) ||
    motion.status !== "Open" ||
    motion.vote ||
    voted.has(voter)
  )
    return null;

  // Only uncast seats are simulated when the playable member votes.
  const remaining = members.filter(
    (member) => member !== voter && !voted.has(member),
  );
  const finalBallots = [
    ...ballots,
    { name: voter, side: vote },
    ...remaining.map((name, index) => ({
      name,
      side: simulatedVote(motion.id, index),
    })),
  ];
  const { yes, no } = tally(finalBallots);
  return {
    status: resultOf({ yes, no }),
    yes,
    no,
    vote,
    ballots: finalBallots,
  };
}

// A decision starts a new reader poll. Keep replies and profile edits made
// while the member vote was being recorded.
export function applyDecision(
  story: Story,
  decision: MemberDecision | Pick<MemberDecision, "status">,
): Story {
  return { ...story, ...decision, publicYes: 0, publicNo: 0, closes: "" };
}

export function clearTakes(profiles: Record<string, Reader>, id: number) {
  return Object.fromEntries(
    Object.entries(profiles).map(([name, reader]) => [
      name,
      {
        ...reader,
        takes: { ...reader.takes, [id]: undefined },
      },
    ]),
  );
}
