import { expect, it } from "vitest";
import { demoEdition } from "./demoEdition";
import { governmentRecord } from "./government";
import { groupDispatches } from "./groupFeed";
import { homeFeed } from "./homeFeed";

it("mixes small groups with large public communities on the first page", () => {
  const { stories, posts } = demoEdition(true);
  const front = homeFeed(stories, posts).slice(0, 6);
  expect(
    front.some((entry) => entry.kind === "motion" && entry.item.seats < 20),
  ).toBe(true);
  expect(
    front.some(
      (entry) => entry.kind === "motion" && entry.item.seats > 1_000_000,
    ),
  ).toBe(true);
  expect(demoEdition().stories.every((story) => !story.population)).toBe(true);
});

it("gives each public community a charter, a real discussion and a vote sized to its roll", () => {
  const { stories, posts, charters } = demoEdition(true);
  const ids = new Set(
    stories.filter((story) => story.population).map((story) => story.groupId),
  );
  for (const id of ids) {
    const { open, decisions, population } = governmentRecord(stories, id);
    expect(charters?.[id]?.purpose).toBeTruthy();
    expect(charters?.[id]?.articles.length).toBeGreaterThan(0);
    expect(
      open.some((story) => story.seats === population && story.replies.length),
    ).toBe(true);
    for (const story of [...open, ...decisions]) {
      expect(story.yes + story.no).toBeLessThanOrEqual(story.seats);
    }
    const feed = groupDispatches(open, decisions, posts);
    expect(
      feed.some((entry) => entry.kind === "post" && entry.entry.replies.length),
    ).toBe(true);
  }
});

it("keeps links to motions, posts and quoted replies unambiguous in the mixed edition", () => {
  const { stories, posts } = demoEdition(true);
  for (const entries of [stories, posts]) {
    expect(new Set(entries.map((entry) => entry.id)).size).toBe(entries.length);
  }
  for (const entry of [...stories, ...posts]) {
    const ids = new Set(entry.replies.map((r) => r.id));
    expect(ids.size).toBe(entry.replies.length);
    for (const reply of entry.replies) {
      if (reply.parentId !== undefined)
        expect(ids.has(reply.parentId)).toBe(true);
    }
  }
  for (const post of posts) {
    if (post.linked !== undefined)
      expect(stories.find((s) => s.id === post.linked)?.groupId).toBe(
        post.groupId,
      );
  }
});
