import { demoArchive } from "./demoArchive";
import { demoCharters } from "./demoCharters";
import { communityExamples, council, societyRoles } from "./communityExamples";
import { interestGroups } from "./interestGroups";
import { demoMotions } from "./motions";
import { demoPosts } from "./posts";
import {
  blank,
  deadlineReached,
  decide,
  isElector,
  resultOf,
  type Reader,
  type Story,
} from "./ballot";
import { openBallotFor, openMotion } from "./proposal";
import {
  isGroupTaken,
  type MotionService,
  type EditionData,
} from "./community";

// Keep the featured story and its reader response together, then mix recent
// activity from friends and larger communities in each Home column.
function frontPage<T extends { createdAt: number }>(
  featured: T[],
  ...others: T[][]
) {
  const [lead, ...rest] = featured;
  const recent = rest
    .concat(...others)
    .sort((a, b) => b.createdAt - a.createdAt);
  return lead ? [lead, ...recent] : recent;
}

export function demoEdition(communities = false): EditionData {
  const now = Date.now();
  const player = "Mina";
  const extra = communities
    ? communityExamples(now)
    : { stories: [], posts: [] };
  const archive = communities ? demoArchive(now) : { stories: [], posts: [] };
  const interests = communities
    ? interestGroups(now)
    : { stories: [], posts: [], charters: {} };
  const stories = frontPage(
    extra.stories,
    demoMotions(now),
    interests.stories,
    archive.stories,
  );
  const posts = frontPage(
    extra.posts,
    demoPosts(now),
    interests.posts,
    archive.posts,
  );
  const writers = new Map(
    posts.map(({ author, writerId }) => [author, writerId]),
  );
  for (const { replies } of [...interests.stories, ...interests.posts]) {
    for (const reply of replies) reply.writerId = writers.get(reply.author);
  }
  // The sample writers chose to post in the groups whose motions they cite.
  const groups = new Map(stories.map((story) => [story.id, story.groupId]));
  return {
    charters: { ...demoCharters, ...interests.charters },
    stories: stories.map((story) => ({ ...story, shareable: true })),
    posts: posts.map((p) => ({
      ...p,
      groupId:
        p.groupId ??
        (p.linked !== undefined ? groups.get(p.linked) : undefined),
      shareable: true,
    })),
    profiles: {
      ...(communities
        ? Object.fromEntries(
            Object.keys(societyRoles).map((n) => [n, blank(n.toLowerCase())]),
          )
        : {}),
      "": blank(),
      [player]: { ...blank("mina"), following: ["flat-6"] },
    },
    name: "",
    player,
    reservedNames: demoFriends,
  };
}

const demoFriends = ["Sol", "Kit"];
export function demoCommunity(
  stories: Story[],
  profiles: Record<string, Reader>,
  name: string,
): MotionService {
  return {
    async vote(id, side, signal) {
      signal.throwIfAborted();
      const motion = stories.find((story) => story.id === id);
      if (!motion || deadlineReached(motion, Date.now())) return null;
      // Only demo profiles appear on the sample community roll. Preserve
      // aggregate votes and leave the other thousands of ballots outstanding.
      if (motion.electorate && motion.population) {
        if (
          !isElector(motion, name) ||
          !Object.hasOwn(profiles, name) ||
          motion.vote ||
          motion.status !== "Open" ||
          motion.yes + motion.no >= motion.seats
        )
          return null;
        const totals = {
          yes: motion.yes + Number(side === "Aye"),
          no: motion.no + Number(side === "Nay"),
        };
        return {
          status:
            motion.yes + motion.no + 1 === motion.seats
              ? resultOf(totals)
              : "Open",
          ...totals,
          vote: side,
          ballots: [],
        };
      }
      return decide(motion, profiles, side, name);
    },
    async publish(draft, signal) {
      signal.throwIfAborted();
      const group = draft.group.trim();
      if (
        !name ||
        !Object.hasOwn(profiles, name) ||
        !group ||
        !draft.draft.trim() ||
        isGroupTaken(stories, group, name)
      )
        return null;

      const id = stories.reduce((max, story) => Math.max(max, story.id), 0) + 1;
      const existing = stories.find((story) =>
        draft.groupId ? story.groupId === draft.groupId : story.group === group,
      );
      if (
        draft.groupId &&
        (!existing ||
          existing.group !== group ||
          !existing.members?.includes(name))
      )
        return null;
      if (openBallotFor(stories, existing?.groupId, draft.draft)) return null;
      const members = existing?.members ?? [name, ...demoFriends];
      const groupId = existing?.groupId ?? `group-${crypto.randomUUID()}`;
      const motion = openMotion(draft, name, id, { groupId, members });
      if (draft.council) {
        if (
          existing?.groupId !== council.groupId ||
          !council.members.includes(name)
        )
          return null;
        // A petition opens a fresh roll, even when the most recent council
        // motion is archived and no longer exposes any electors.
        return {
          ...motion,
          population: council.population,
          seats: council.seats,
          electorate: council.electorate,
          office: council.office,
          electors: [...council.electors],
        };
      }
      if (existing?.population && existing.electorate)
        return {
          ...motion,
          population: existing.population,
          seats: existing.population,
          electorate: "active_members",
          electors: members,
        };
      return motion;
    },
  };
}
