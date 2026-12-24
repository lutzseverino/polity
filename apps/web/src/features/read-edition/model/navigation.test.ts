import { describe, it, expect } from "vitest";
import { proposalTransition, restorePage } from "./navigation";

describe("proposal history", () => {
  it("returns to the original draft through the preview and an invitation", () => {
    expect(
      proposalTransition("publish", "write", "invite", {
        section: "Home",
        g: "",
        page: "publish",
        proposalTrail: ["write", "choose"],
      }),
    ).toEqual({ back: 3 });
  });
  it("starts a fresh sequence when editing a poll opened from the masthead", () => {
    expect(proposalTransition("poll", "write", null)).toEqual({});
    expect(proposalTransition("write", "choose", null)).toEqual({
      trail: ["write"],
    });
  });
});

describe("restoring incomplete proposals", () => {
  const draft = { hasDraft: true, hasTally: false, signedIn: false };
  it("returns to the question after an edit invalidates a tally", () => {
    expect(restorePage("receipt", draft)).toBe("poll");
    expect(restorePage("receipt", { ...draft, hasTally: true })).toBe(
      "receipt",
    );
  });
  it("never restores a step that needs a missing proposal or profile", () => {
    expect(restorePage("publish", draft)).toBe("choose");
    expect(restorePage("publish", { ...draft, hasDraft: false })).toBe("write");
    expect(restorePage("post", draft)).toBe("post");
  });
});
