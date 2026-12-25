import { expect, it } from "vitest";
import { demoEdition } from "./demoEdition";
import { groupDispatches } from "./groupFeed";

it("keeps group posts local and shows citations once, only alongside the visible motion", () => {
  const { stories, posts } = demoEdition();
  const [first, second] = stories;
  const local = {
    ...posts[0],
    id: 100,
    createdAt: posts[0].createdAt - 1,
    linked: undefined,
    groupId: first.groupId,
  };
  const linked = { ...local, id: 101, linked: first.id };
  const external = { ...local, id: 102, linked: second.id };
  const hidden = { ...local, id: 103, linked: -1 };
  const profile = { ...linked, id: 104, groupId: undefined };
  const entries = [local, linked, external, hidden, profile, posts[0]];
  const feed = (story: typeof first) =>
    groupDispatches([story], [], entries).map((item) => item.entry);
  expect(feed(first)).toEqual([posts[0], local, linked]);
  expect(feed(second)).toEqual([]);
  expect(groupDispatches([first], [], entries, "record")).toEqual([]);
  expect(groupDispatches([], [], entries)).toEqual([]);
});

it("leaves the lead out of the stream and makes space for discussion between votes", () => {
  const { stories, posts } = demoEdition();
  const lead = stories[0];
  const next = { ...lead, id: 900 };
  const entries = groupDispatches([lead, next], [], [posts[0]]);
  expect(entries.map((item) => item.entry)).toEqual([posts[0], next]);
  expect(groupDispatches([lead, next], [], [], "record")).toEqual([]);
  expect(groupDispatches([lead, next], [], [], "votes")).toEqual([]);
});
