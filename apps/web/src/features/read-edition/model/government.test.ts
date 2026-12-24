import { groupDispatches } from "./groupFeed";
import { describe, expect, it } from "vitest";
import { demoEdition } from "./demoEdition";
import { governmentRecord } from "./government";

describe("government record", () => {
  const { stories } = demoEdition(true);
  it("keeps the office, citizen roll and group distinct", () => {
    const { population, open, decisions, latest } = governmentRecord(
      [...stories].reverse(),
      "night-screen",
    );
    expect(population).toBe(48216);
    expect(open.map((m) => [m.id, m.seats])).toEqual([
      [132, 48216],
      [133, 13],
    ]);
    expect(decisions[0].id).toBe(129);
    expect(decisions).toHaveLength(11);
    expect(latest?.reply.id).toBe(-101);
    expect(
      governmentRecord(
        [{ ...open[1], population: undefined, members: undefined }],
        "night-screen",
      ).population,
    ).toBeUndefined();
  });
  it("tracks a fresh reply on an older decision without moving it into open business", () => {
    const [decision] = governmentRecord(stories, "night-screen").decisions;
    const reply = {
      id: 99,
      text: "Who chose the film?",
      createdAt: Date.now(),
      author: "Guest",
    };
    const record = governmentRecord(
      stories.map((s) =>
        s.id === decision.id ? { ...s, replies: [...s.replies, reply] } : s,
      ),
      "night-screen",
    );
    expect(record.latest?.story.id).toBe(decision.id);
    expect(record.latest?.reply).toEqual(reply);
    expect(record.open).not.toContain(record.latest?.story);
  });
});

describe("public government", () => {
  const { stories, posts, charters } = demoEdition(true);
  const { open, decisions } = governmentRecord(stories, "night-screen");
  it("counts council seats separately from the review bench and independent officers", () => {
    const bodies = charters?.["night-screen"]?.institutions ?? [];
    const council = bodies.find((b) => b.kind === "council");
    expect(council?.offices).toHaveLength(13);
    const names = bodies.flatMap((b) => b.offices.map((o) => o.holder));
    expect(new Set(names).size).toBe(19);
    expect(council?.offices.find((o) => o.holder === "Finn")?.role).toBe(
      "Treasurer",
    );
  });
  it("paginates only posts about visible business and keeps the record free of commentary", () => {
    const dispatches = groupDispatches(open, decisions, posts);
    expect(dispatches).toHaveLength(24);
    expect(
      dispatches.filter((d) => d.kind === "proceeding").map((d) => d.entry),
    ).toEqual(open.slice(1));
    expect(
      dispatches.filter((d) => d.kind === "post").map((d) => d.entry),
    ).not.toContain(posts.find((p) => p.linked === 126));
    expect(
      groupDispatches(open, decisions, posts, "record").map((d) => d.entry.id),
    ).toEqual(decisions.map((d) => d.id));
    expect(groupDispatches([], [], posts)).toEqual([]);
  });
});
