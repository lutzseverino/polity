import { expect, it } from "vitest";
import { demoEdition } from "./demoEdition";
import { demoAvatars } from "./demoAvatars";

it.each([false, true])(
  "gives every sample writer, commenter and login a distinct avatar (communities %s)",
  (communities) => {
    const { stories, posts, profiles } = demoEdition(communities);
    const names = new Set([
      ...Object.keys(profiles).filter(Boolean),
      ...[...stories, ...posts].flatMap(({ author, replies }) => [
        author,
        ...replies.map((reply) => reply.author),
      ]),
    ]);
    const avatars = demoAvatars(communities);
    expect(new Set(avatars.keys())).toEqual(names);
    expect(new Set(avatars.values()).size).toBe(names.size);
  },
);
