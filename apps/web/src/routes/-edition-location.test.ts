import { describe, expect, it } from "vitest";
import { editionSearch, readEditionLocation } from "./-edition-location";
describe("public edition destinations", () => {
  it.each([
    "section=results",
    "section=open&motion=126",
    "groups=1",
    "section=following&groups=1",
    "group=126",
    "group=flat-6",
    "group=night-screen&view=government",
    "group=night-screen&view=government&branch=assembly",
    "group=night-screen&view=government&branch=charter",
    "group=night-screen&view=government&branch=screening-council&office=treasurer",
    "group=night-screen&view=government&office=treasurer",
    "group=night-screen&view=government&office=returning-officer",
    "group=night-screen&view=record",
    "group=night-screen&view=votes",
    "author=ada",
    "decision=124",
    "replies=126",
    "replies=126&comment=0",
    "replies=132&comment=-101",
    "backchat=1",
    "post=2",
    "post=2&comment=0",
    "post=2&comment=-1",
    "post=20&view=replies",
    "post=19&view=reply",
    "author=1",
    "write=1",
    "desk=1",
    "new=1",
  ])("round-trips %s", (search) => {
    expect(editionSearch(readEditionLocation(search))).toEqual(search);
  });
  it.each(["post", "story", "reply", "group", "decision", "author"] as const)(
    "keeps local %s identifiers and subviews out of the URL",
    (page) => {
      expect(
        editionSearch({
          page,
          id: 41,
          section: "Posts",
          g: "",
          localSession: "first",
          replyId: 3,
          postView: "replies",
          groupView: "government",
          office: "chair",
        }),
      ).toBe("section=posts");
    },
  );
  it("keeps local comment targets out of public links", () => {
    expect(
      editionSearch({
        section: "Home",
        g: "",
        page: "post",
        id: 4,
        replyId: 99,
        localReply: true,
      }),
    ).toBe("post=4");
  });
  it("ignores office targets outside Government", () => {
    expect(
      editionSearch(
        readEditionLocation("group=flat-6&view=votes&office=chair"),
      ),
    ).toBe("group=flat-6&view=votes");
  });
  it("does not interpret unknown sections or malformed identifiers as public stories", () => {
    expect(
      readEditionLocation("section=constructor&post=-2&motion=abc"),
    ).toEqual({ section: "Home", g: "" });
  });
  it("does not expose a draft, private group filter, or intermediate step on the URL", () => {
    expect(
      editionSearch({
        section: "Home",
        g: "Private dinner",
        page: "receipt",
        id: 127,
        dialog: true,
      }),
    ).toEqual("new=1");
  });
});
