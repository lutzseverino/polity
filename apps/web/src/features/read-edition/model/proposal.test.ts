import { petitionDetails } from "./institutions";
import { describe, expect, it } from "vitest";
import { demoCommunity, demoEdition } from "./demoEdition";
import { demoMotions } from "./motions";
import {
  measureProposal,
  startProposal,
  reviseProposal,
  pollText,
  openMotion,
} from "./proposal";

const examples = demoMotions(0);
describe("one proposal from chat to a member vote", () => {
  const poll = reviseProposal(startProposal(" Bring cake. ", "Flat 6"), {
    type: "preview",
  });
  const counted = reviseProposal(poll, { type: "tally", count: [4, 2] });
  it("rejects a second open ballot for the same question within a group", async () => {
    const { stories, profiles } = demoEdition();
    const service = demoCommunity(stories, profiles, "Mina");
    const draft = {
      draft: "  STOP calling   the sofa a spare room? ",
      group: "Flat 6",
      groupId: "flat-6",
      source: "Flat 6",
      reason: "More context.",
    };
    const signal = new AbortController().signal;
    expect(await service.publish(draft, signal)).toBeNull();
    expect(
      await service.publish({ ...draft, draft: "Call it the sofa." }, signal),
    ).toMatchObject({ group: "Flat 6" });
    expect(
      await service.publish(
        { ...draft, groupId: undefined, group: "Flat 7" },
        signal,
      ),
    ).toMatchObject({ group: "Flat 7" });
  });
  it("preserves excess input until both fields are within the publication limits", () => {
    const draft = "📜".repeat(180);
    const reason = "a".repeat(400);
    expect(measureProposal({ draft, reason }).ready).toBe(true);
    const over = reviseProposal(startProposal(), {
      type: "edit",
      changes: { draft: draft + "!", reason: reason + "?!" },
    });
    expect(measureProposal(over)).toMatchObject({
      rule: { excess: 1 },
      explanation: { excess: 2 },
      ready: false,
    });
    expect(() =>
      openMotion({ ...over, group: "Tea" }, "Bea", 127, {
        groupId: "tea",
        members: ["Bea"],
      }),
    ).toThrow();
  });
  it("only shares the question and explanation", () => {
    expect(
      pollText(
        counted,
        "Should we make this a rule?",
        "Reply aye or nay in this chat.",
      ),
    ).toEqual(
      "Polity • Should we make this a rule?\n\nBring cake.\n\nReply aye or nay in this chat.",
    );
  });
  it("reuses the question without importing chat replies or treating respondents as members", () => {
    const ready = reviseProposal(counted, {
      type: "group",
      group: "Housemates",
    });
    expect(ready.count).toEqual([4, 2]);
    expect(
      openMotion(ready, "Bea", 127, {
        groupId: "tea",
        members: ["Bea", "Sol", "Kit"],
      }),
    ).toMatchObject({
      title: "Bring cake.",
      group: "Housemates",
      members: ["Bea", "Sol", "Kit"],
      seats: 3,
      source: "Flat 6",
      yes: 0,
      no: 0,
      publicYes: 0,
      publicNo: 0,
      replies: [],
    });
  });
  it("keeps the existing members but starts a fresh ballot for the next motion", () => {
    const { group, members } = examples[1];
    const next = reviseProposal(counted, { type: "group", group });
    const story = openMotion(next, "Mina", 127, {
      groupId: examples[1].groupId,
      members: members ?? [],
    });
    expect(story).toMatchObject({
      members,
      author: "Mina",
      seats: 5,
      yes: 0,
      no: 0,
    });
    expect(story.ballots).toBeUndefined();
    expect(() =>
      openMotion(next, "Bea", 127, {
        groupId: examples[1].groupId,
        members: members ?? [],
      }),
    ).toThrow();
  });
  it("resets the tally on changing the question", () => {
    expect(
      reviseProposal(counted, {
        type: "edit",
        changes: { draft: "Bring tea." },
      }),
    ).toMatchObject({ polled: false, count: null, draftCount: ["", ""] });
  });
  it("also works without a chat poll", () => {
    expect(
      openMotion({ ...startProposal("Tea"), group: "Club" }, "A", 1, {
        groupId: "tea",
        members: ["A"],
      }).title,
    ).toBe("Tea");
    expect(() =>
      openMotion(poll, "A", 1, { groupId: "tea", members: ["A"] }),
    ).toThrow();
  });
});

describe("Night Screen petitions", () => {
  const signal = new AbortController().signal;
  const petition = {
    group: "Night Screen Society",
    groupId: "night-screen",
    draft: "Book a silent film with a live score.",
    reason: "",
    source: "",
    council: true,
  };

  it.each(["Nia", "Finn"])(
    "lets %s petition but reserves the ballot for councillors",
    async (author) => {
      const { stories, profiles } = demoEdition(true);
      const motion = await demoCommunity(stories, profiles, author).publish(
        petition,
        signal,
      );
      expect(motion).toMatchObject({
        author,
        members: ["Nia", "Finn"],
        population: 48216,
        electorate: "office_holders",
        office: "Council",
        seats: 13,
        electors: ["Finn"],
        yes: 0,
        no: 0,
      });
      if (!motion) throw new Error("Missing council ballot");
      const ballots = [motion, ...stories];
      const nia = demoCommunity(ballots, profiles, "Nia");
      expect(await nia.vote(motion.id, "Aye", signal)).toBeNull();
      expect(
        await demoCommunity(ballots, profiles, "Finn").vote(
          motion.id,
          "Aye",
          signal,
        ),
      ).toMatchObject({
        yes: 1,
        no: 0,
        status: "Open",
      });
      expect(
        await nia.publish({ ...petition, council: false }, signal),
      ).toBeNull();
      expect(
        await nia.publish(
          { ...petition, draft: "Hide spoilers.", council: false },
          signal,
        ),
      ).toMatchObject({
        electorate: "active_members",
        electors: ["Nia", "Finn"],
        seats: 48216,
      });
    },
  );

  it("rejects outsiders and prevents filing a council vote in another group", async () => {
    const { stories, profiles } = demoEdition(true);
    const mina = demoCommunity(stories, profiles, "Mina");
    expect(await mina.publish(petition, signal)).toBeNull();
    expect(
      await mina.publish(
        { ...petition, group: "Flat 6", groupId: "flat-6" },
        signal,
      ),
    ).toBeNull();
    expect(
      await mina.publish(
        { ...petition, group: "New cinema", groupId: undefined },
        signal,
      ),
    ).toBeNull();
  });

  it("keeps the work when switching voters and clears the council choice on leaving the group", () => {
    const draft = reviseProposal(startProposal(), {
      type: "start",
      ...petition,
    });
    const edited = reviseProposal(draft, {
      type: "edit",
      changes: { reason: "A first for this town." },
    });
    expect(edited.council).toBe(true);
    const citizen = reviseProposal(edited, {
      type: "group",
      group: petition.group,
      council: false,
    });
    expect(citizen).toEqual({ ...edited, council: false });
    expect(
      reviseProposal(edited, { type: "nameGroup", value: "New cinema" })
        .council,
    ).toBeFalsy();
    expect(
      reviseProposal(edited, { type: "group", group: "Flat 6" }).council,
    ).toBeFalsy();
  });
});

describe("the public petition preview", () => {
  const institutions =
    demoEdition(true).charters?.["night-screen"]?.institutions;
  it("uses the current office list and prompts without granting voting rights", () => {
    expect(petitionDetails(institutions, "Nia")).toMatchObject({
      name: "Screening council",
      seats: 13,
      holdsSeat: false,
    });
    expect(petitionDetails(institutions, "Nia")?.proposals[0]).toContain(
      "ticket fund",
    );
    expect(petitionDetails(institutions, "Finn")?.holdsSeat).toBe(true);
    expect(petitionDetails(institutions, "")).toBeUndefined();
    expect(
      petitionDetails(
        institutions?.filter((body) => body.kind !== "council"),
        "Finn",
      ),
    ).toBeUndefined();
  });

  it("requires a petition provision and follows a different register", () => {
    const council = institutions?.find((body) => body.kind === "council");
    if (!council) throw new Error("Missing council");
    expect(
      petitionDetails([{ ...council, petitions: undefined }], "Finn"),
    ).toBeUndefined();
    expect(
      petitionDetails(
        [
          {
            ...council,
            name: "Book committee",
            offices: [{ holder: "Nia", role: "Chair", remit: "Books" }],
          },
        ],
        "Nia",
      ),
    ).toMatchObject({
      name: "Book committee",
      seats: 1,
      holdsSeat: true,
    });
  });
});
