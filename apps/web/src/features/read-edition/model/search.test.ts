import { describe, expect, it } from "vitest";

import { demoPosts } from "./posts";
import { demoEdition } from "./demoEdition";
import { demoMotions } from "./motions";
import { searchSuggestion, searchEdition } from "./search";

const dispatches = demoPosts(0);
const examples = demoMotions(0);

describe("edition search", () => {
  const story = { ...examples[0], id: 1, group: "Orchid", groupId: "club-77" };
  const post = {
    ...dispatches[0],
    id: 1,
    author: "Orchid",
    writerId: "person-42",
  };

  const stories = [
    { ...story, id: 2 },
    { ...story, status: "Passed" as const },
  ];
  const posts = [{ ...post, id: 2 }, post];

  it("resolves exact printed numbers and combined terms in either search", () => {
    const motions = [
      { ...story, id: 132, title: "Keep the ending", group: "Flat 6" },
      { ...story, id: 1320, status: "Passed" as const },
    ];
    for (const term of [
      "132",
      "№ 132",
      "#132",
      "Motion 132",
      "No. 132",
      "Motion No. 132",
      "motion №132",
      "ending #132 Flat",
      "132 flat",
      "ending Flat 6",
    ]) {
      expect(searchEdition(term, motions, [])).toMatchObject([
        { page: "story", id: 132 },
      ]);
    }
    expect(searchEdition("motion #1320", motions, [])).toMatchObject([
      { page: "decision", id: 1320 },
    ]);
    expect(searchEdition("№ 13", motions, [])).toEqual([]);
    expect(searchEdition("№ 132 nonsense", motions, [])).toEqual([]);
  });

  it("lists each name once before its individual contributions", () => {
    const results = searchEdition("  orCH  ", stories, posts);
    expect(results).toMatchObject([
      { page: "group", title: "Orchid", id: "club-77" },
      { page: "author", title: "Orchid", id: "person-42" },
      { page: "story", id: 2 },
      { page: "decision", id: 1 },
      { page: "post", id: 2 },
      { page: "post", id: 1 },
    ]);
    const keys = results.map((result) => result.key);
    expect(new Set(keys).size).toBe(results.length);
  });

  it("keeps the same focus keys after publication and a motion closing", () => {
    const [group, author, motion, article] = searchEdition(
      "orchid",
      [story],
      [post],
    );
    const updated = searchEdition("orchid", stories, posts);
    expect(updated).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          page: "group",
          id: group.id,
          key: group.key,
        }),
        expect.objectContaining({
          page: "author",
          id: author.id,
          key: author.key,
        }),
        expect.objectContaining({ page: "decision", key: motion.key }),
        expect.objectContaining({ page: "post", id: 1, key: article.key }),
      ]),
    );
  });

  it("keeps guest posts and motion bylines searchable without author pages", () => {
    const guest = { ...post, author: "Guest", writerId: "" };
    expect(searchEdition("Guest", [], [guest])).toMatchObject([
      { page: "post" },
    ]);
    expect(searchEdition(story.author, [story], [])).toMatchObject([
      { page: "story" },
    ]);
  });

  it("keeps the initial reading list and body matches free of unrelated profiles", () => {
    const motions = [{ ...story, body: "On the train" }];
    const articles = [{ ...post, title: "Notes", body: "The train home" }];
    for (const query of [" ", "train"]) {
      expect(searchEdition(query, motions, articles)).toMatchObject([
        { page: "story" },
        { page: "post", title: "Notes" },
      ]);
    }
    expect(searchEdition("zeppelin", motions, articles)).toEqual([]);
  });
});

it("keeps links stable after a rename and distinguishes identical display names", () => {
  const renamed = { ...examples[0], group: "Market" };
  const sameName = { ...examples[1], group: "Market" };
  const writer = { ...dispatches[0], author: "Market" };
  const results = searchEdition("Market", [renamed, sameName], [writer]);
  expect(results.slice(0, 3).map((r) => r.id)).toEqual([
    examples[0].groupId,
    examples[1].groupId,
    dispatches[0].writerId,
  ]);
});
it("offers a missing letter only for an unambiguous searchable term", () => {
  const film = { ...examples[0], title: "Keep spoilers out of reviews." };
  expect(searchSuggestion("spoilr", [film], [])).toBe("spoiler");
  expect(searchSuggestion("spoilr", [], [])).toBeUndefined();
  const post = { ...dispatches[0], body: "A spoiled ending or a spoiler?" };
  expect(searchSuggestion("spoilr", [], [post])).toBe("spoiler");
  expect(searchSuggestion("spoile", [], [post])).toBeUndefined();
});

it("suggests the sofa motion for a doubled final letter", () => {
  expect(searchSuggestion("sofaa", examples, dispatches)).toBe("sofa");
  expect(searchSuggestion("zzzz", examples, dispatches)).toBeUndefined();
});

describe("public offices in edition search", () => {
  const { stories, posts, charters } = demoEdition(true);
  it("finds the council once and links to the whole branch", () => {
    const results = searchEdition("council", stories, posts, charters);
    expect(
      results.filter(
        (result) =>
          result.page === "group" &&
          result.branch &&
          result.id === "night-screen",
      ),
    ).toMatchObject([
      {
        title: "Screening council",
        branch: { id: "screening-council", group: "Night Screen Society" },
      },
    ]);
  });
  it.each(["Finn", " TreASUrer ", "finn treasurer"])(
    "finds the same council seat only once for %s",
    (term) => {
      const results = searchEdition(term, stories, posts, charters);
      expect(
        results.filter((result) => result.page === "group" && result.office),
      ).toMatchObject([
        {
          page: "group",
          id: "night-screen",
          title: "Finn",
          office: {
            id: "treasurer",
            institution: "Screening council",
            role: "Treasurer",
          },
        },
      ]);
    },
  );
  it("finds an independent officer and suggests a corrected office title", () => {
    expect(searchEdition("Ombud", stories, posts, charters)[0]).toMatchObject({
      page: "group",
      title: "Zoe",
      office: { id: "ombud" },
    });
    expect(searchSuggestion("auditr", stories, posts, charters)).toBe(
      "auditor",
    );
    expect(searchSuggestion("ombudd", stories, posts, charters)).toBe("ombud");
  });
  it("keeps other editions, member rolls and unrequested office records out of results", () => {
    const friends = demoEdition();
    expect(
      searchEdition("Ombud", friends.stories, friends.posts, charters),
    ).toEqual([]);
    expect(searchEdition("Mina", [examples[1]], [], charters)).toEqual([]);
    expect(
      searchEdition(" ", stories, posts, charters).some(
        (result) => result.page === "group",
      ),
    ).toBe(false);
  });
});
