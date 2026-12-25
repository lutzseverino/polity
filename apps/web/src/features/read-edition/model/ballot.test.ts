import { describe, expect, it } from "vitest";
import {
  applyDecision,
  ballotsFirst,
  voteDue,
  blank,
  clearTakes,
  decide,
  isMember,
  isElector,
} from "./ballot";
import { demoMotions } from "./motions";
import { openMotion, startProposal } from "./proposal";

const examples = demoMotions(0);

describe("sample member decisions", () => {
  const sofa = examples[1];

  it("brings the earliest eligible deadline first without parsing the display language", () => {
    const first = { ...sofa, closes: "soon", closesAt: 100 };
    const later = { ...sofa, closes: "later", closesAt: 200 };
    const unknown = { ...sofa, closesAt: undefined };
    const items = [unknown, later, examples[0], first];
    expect(ballotsFirst(items, "Mina")).toEqual([
      first,
      later,
      unknown,
      examples[0],
    ]);
    expect(items[0]).toBe(unknown);
  });

  it("only prioritizes uncast ballots for the current voter", () => {
    const voted = { ...sofa, vote: "Aye" as const };
    const closed = { ...sofa, status: "Passed" as const };
    const motions = [examples[0], voted, sofa, closed];
    expect(motions.filter((m) => voteDue(m, "Mina"))).toEqual([sofa]);
    expect(ballotsFirst(motions, "Mina")).toEqual([
      sofa,
      examples[0],
      voted,
      closed,
    ]);
    expect(ballotsFirst(motions, "")).toEqual(motions);
    expect(motions[0]).toBe(examples[0]);
  });

  it("recognizes Mina as a member of Flat 6 without making her the proposer", () => {
    expect(sofa.author).toBe("Kit");
    expect(isMember(sofa, "Mina")).toBe(true);
    expect(isMember(examples[0], "Mina")).toBe(false);
    expect(isMember(sofa, "")).toBe(false);
  });

  it.each(["", "Sol", "Mina", "Kit"])(
    "rejects a guest, nonmember, absent profile or member who already voted (%s)",
    (voter) => {
      const profiles = { "": blank(), Sol: blank(), Kit: blank() };
      expect(decide(sofa, profiles, "Nay", voter)).toBeNull();
    },
  );

  it("keeps group membership separate from the electorate for each motion", () => {
    const council = {
      ...sofa,
      electorate: "office_holders" as const,
      office: "Council",
      seats: 2,
      electors: ["Lou", "Kit"],
      ballots: [],
      yes: 0,
      no: 0,
    };
    expect(isMember(council, "Mina")).toBe(true);
    expect(isElector(sofa, "Mina")).toBe(true);
    const citizen = { ...sofa, electorate: "active_members" as const };
    expect(isElector(citizen, "Mina")).toBe(false);
    expect(isElector({ ...citizen, electors: sofa.members }, "Mina")).toBe(
      true,
    );
    expect(isElector(council, "Mina")).toBe(false);
    expect(isElector({ ...council, electors: undefined }, "Kit")).toBe(false);
    expect(decide(council, { Mina: blank() }, "Aye", "Mina")).toBeNull();
    const result = decide(council, { Kit: blank() }, "Aye", "Kit");
    expect(result?.ballots.map((b) => b.name)).toEqual(["Kit", "Lou"]);
    expect(
      isElector(
        { ...sofa, electorate: "active_members", electors: ["Lou"] },
        "Mina",
      ),
    ).toBe(false);
  });

  it("requires a profile of the voter's own even when the name is inherited", () => {
    const proposal = openMotion(
      { ...startProposal("Tea"), group: "Club" },
      "constructor",
      127,
      { groupId: "tea", members: ["constructor"] },
    );
    expect(decide(proposal, {}, "Aye", "constructor")).toBeNull();
  });

  it.each([
    ["Aye", "Passed", 3, 2],
    ["Nay", "Rejected", 2, 3],
  ] as const)("lets Mina break the tie with %s", (vote, status, yes, no) => {
    const result = decide(sofa, { Mina: blank() }, vote, "Mina");
    if (!result) throw new Error("Expected an eligible member ballot");
    const story = applyDecision(sofa, result);
    expect(story).toMatchObject({
      status,
      yes,
      no,
      seats: 5,
      closes: "",
      ballots: [...(sofa.ballots ?? []), { name: "Mina", side: vote }],
    });
    expect(sofa).toMatchObject({ status: "Open", yes: 2, no: 2 });
    expect(sofa.ballots).toHaveLength(4);
    expect(decide(story, { Mina: blank() }, vote, "Mina")).toBeNull();
  });

  it.each(["Aye", "Nay"] as const)(
    "keeps reader opinion separate from the %s member vote and the subsequent verdict poll",
    (vote) => {
      const proposal = {
        ...openMotion({ ...startProposal("Tea"), group: "Club" }, "Mina", 127, {
          groupId: "tea",
          members: ["Mina", "Sol", "Kit"],
        }),
        publicYes: 1,
        publicNo: 1,
      };
      const mina = { ...blank(), takes: { 127: "Aye", 124: "Nay" } as const };
      const guest = { ...blank(), takes: { 127: "Nay" } as const };
      const result = decide(proposal, { Mina: mina, "": guest }, vote, "Mina");
      if (!result) throw new Error("Expected an eligible member ballot");
      const story = applyDecision(proposal, result);
      const readers = clearTakes({ Mina: mina, "": guest }, proposal.id);
      expect(decide(story, readers, vote, "Mina")).toBeNull();
      expect(story).toMatchObject({
        status: vote === "Nay" ? "Rejected" : "Passed",
        publicYes: 0,
        publicNo: 0,
        vote,
        ballots: [
          { name: "Mina", side: vote },
          { name: "Sol", side: "Aye" },
          { name: "Kit", side: "Nay" },
        ],
      });
      expect(story.yes + story.no).toBe(3);
      expect(readers.Mina.takes[127]).toBeUndefined();
      expect(readers[""].takes[127]).toBeUndefined();
      expect(readers.Mina.takes[124]).toBe("Nay");
      expect(mina.takes[127]).toBe("Aye");
    },
  );
});
