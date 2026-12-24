import { expect, it } from "vitest";
import { demoEdition } from "./demoEdition";
import { selectFeed } from "./homeFeed";
import { blank } from "./ballot";

it("includes group writing once in Following and excludes a profile post that merely quotes its motion", () => {
  const { stories, posts } = demoEdition();
  const post = posts.find((entry) => entry.groupId && entry.linked);
  if (!post?.groupId) throw new Error("Missing sample group post");
  const profile = {
    ...post,
    id: 109,
    groupId: undefined,
    writerId: "another-writer",
  };
  const me = { ...blank(), following: [post.groupId] };
  const feed = () =>
    selectFeed({
      section: "Following",
      stories,
      posts: [profile, post],
      me,
      viewer: "",
    }).entries.filter((entry) => entry.kind === "post");
  expect(feed()).toEqual([{ kind: "post", item: post }]);
  me.authors.push(post.writerId);
  expect(feed()).toEqual([{ kind: "post", item: post }]);
  me.authors.push(profile.writerId);
  expect(feed().map((entry) => entry.item.id)).toEqual([109, post.id]);
});
