import { describe, expect, it } from "vitest";
import { blank } from "./ballot";
import { claimGuestActivity } from "./guestActivity";
import { restore } from "./replies";
import { demoPosts } from "./posts";
import { demoMotions } from "./motions";

const dispatches = demoPosts(0);
const examples = demoMotions(0);

describe("moving from guest to a profile", () => {
  it("withdraws a guest opinion when the account holds a seat without changing the member tally", () => {
    const story = { ...examples[1], publicYes: 5, publicNo: 4 };
    const guest = { ...blank(), takes: { [story.id]: "Aye" as const } };
    const merged = claimGuestActivity(
      guest,
      blank(),
      [story],
      [],
      undefined,
      "Mina",
    );
    expect(merged.reader.takes[story.id]).toBeUndefined();
    expect(merged.stories[0]).toMatchObject({
      publicYes: 4,
      publicNo: 4,
      yes: story.yes,
      no: story.no,
    });
  });
  it("counts a person's most recent take and like only once without changing their byline", () => {
    const story = { ...examples[0], publicYes: 1, publicNo: 1 };
    const post = { ...dispatches[0], author: "Guest", likes: 2 };
    const guest = {
      ...blank(),
      liked: [post.id],
      savedPosts: [post.id],
      takes: { [story.id]: "Nay" as const },
    };
    const account = {
      ...blank(),
      liked: [post.id],
      savedPosts: [post.id, 1],
      takes: { [story.id]: "Aye" as const },
    };
    const result = claimGuestActivity(guest, account, [story], [post]);
    expect(result.reader.takes[story.id]).toBe("Nay");
    expect(result.stories[0]).toMatchObject({ publicYes: 0, publicNo: 1 });
    expect(result.posts[0]).toMatchObject({ likes: 1, author: "Guest" });
    expect(result.reader.savedPosts).toEqual([post.id, 1]);
    expect(account.takes[story.id]).toBe("Aye");
  });
  it("preserves the prior profile choice if the guest withdrew theirs", () => {
    const story = examples[0];
    const result = claimGuestActivity(
      { ...blank(), takes: { [story.id]: undefined } },
      { ...blank(), takes: { [story.id]: "Aye" } },
      [story],
      [],
    );
    expect(result.reader.takes[story.id]).toBe("Aye");
    expect(result.stories[0]).toEqual(story);
  });
});
it("restores a deleted post once, preserving any newer writing", () => {
  const [latest, removed, first] = [3, 2, 1].map((id) => ({
    ...dispatches[0],
    id,
  }));
  const result = restore([latest, first], removed);
  expect(result).toEqual([latest, removed, first]);
  expect(restore(result, removed)).toEqual(result);
});

it("only renames local posts with the guest's consent and leaves replies alone", () => {
  const profile = blank("writer-93");
  const local = {
    ...dispatches[0],
    writerId: "",
    author: "Guest",
    replies: [{ id: 7, createdAt: 0, author: "Guest", text: "Tea?" }],
  };
  const posts = [local, { ...local, id: 999, shareable: true }, dispatches[1]];
  const claimed = claimGuestActivity(blank(), profile, [], posts, {
    writerId: profile.id,
    author: "Ray",
  });
  expect(claimed.posts[0]).toMatchObject({
    writerId: profile.id,
    author: "Ray",
    replies: local.replies,
  });
  expect(claimed.posts.slice(1)).toEqual(posts.slice(1));
  expect(claimGuestActivity(blank(), profile, [], posts).posts).toEqual(posts);
});
