import { describe, expect, it } from "vitest";
import { amendReply, removeReply, restore } from "./replies";

describe("editing a discussion", () => {
  const first = {
    id: 2,
    author: "Jo",
    writerId: "writer-1",
    createdAt: 0,
    text: "Older",
  };
  const next = {
    id: 3,
    author: "Jo",
    writerId: "writer-1",
    createdAt: 0,
    text: "Newer",
  };
  const thread = { replies: [next, first] };
  it("edits by identity even when a new message changes the row index", () => {
    expect(amendReply(thread, 2, "writer-1", " Revised ").replies).toEqual([
      next,
      { ...first, text: "Revised" },
    ]);
    expect(thread.replies[1].text).toBe("Older");
  });
  it("does not apply a change requested by someone using the same display name", () => {
    expect(removeReply(thread, 2, "Jo")).toEqual(thread);
    expect(amendReply(thread, 2, "Jo", "Changed")).toEqual(thread);
  });
  it("undo preserves newer replies and is idempotent", () => {
    const after = removeReply(thread, 2, "writer-1");
    expect(after.replies).toEqual([next]);
    expect(restore(after.replies, first)).toEqual(thread.replies);
    expect(restore(thread.replies, first)).toEqual(thread.replies);
  });
});
