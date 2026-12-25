import { describe, expect, it } from "vitest";
import { excerpt } from "./excerpt";

describe("Reading excerpts", () => {
  it("uses the first paragraph without a dangling fragment from the next one", () => {
    expect(excerpt("An opening paragraph.\n\nThe rest of the story.")).toBe(
      "An opening paragraph.",
    );
  });
  it("ends at a word or sentence boundary when one is available", () => {
    expect(excerpt("a".repeat(116) + " followed by more")).toBe(
      "a".repeat(116) + "…",
    );
    expect(excerpt("First note." + "x".repeat(500))).toBe("First note.");
    expect(excerpt("🌷".repeat(121))).toBe("🌷".repeat(120) + "…");
  });
});
