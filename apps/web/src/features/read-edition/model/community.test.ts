import { describe, expect, it } from "vitest";

import { blank } from "./ballot";
import { demoCommunity, demoEdition } from "./demoEdition";
import { demoMotions } from "./motions";

const examples = demoMotions(Date.now());

const signal = new AbortController().signal;
const draft = { draft: "Make tea.", group: "Flat 6", reason: "", source: "" };
const profiles = { Mina: blank(), Bea: blank() };
const member = demoCommunity(examples, profiles, "Mina");
const visitor = demoCommunity(examples, profiles, "Bea");

describe("demo community", () => {
  it("distinguishes a refused ballot from a motion that failed", async () => {
    expect(await visitor.vote(125, "Nay", signal)).toBeNull();
    expect(await member.vote(999, "Nay", signal)).toBeNull();
    expect(await member.vote(125, "Nay", signal)).toMatchObject({
      status: "Rejected",
      yes: 2,
      no: 3,
    });
  });

  it("only lets members reuse a group and preserves its roll", async () => {
    expect(await visitor.publish(draft, signal)).toBeNull();
    expect(
      await visitor.publish({ ...draft, group: " flat 6 " }, signal),
    ).toBeNull();
    expect(await member.publish(draft, signal)).toMatchObject({
      author: "Mina",
      group: "Flat 6",
      members: examples[1].members,
      id: 127,
    });
  });
});
it("publishes into the selected group and refuses stale group references", async () => {
  const groupId = examples[1].groupId;
  expect(await member.publish({ ...draft, groupId }, signal)).toMatchObject({
    groupId,
  });
  expect(
    await member.publish({ ...draft, groupId: "unknown" }, signal),
  ).toBeNull();
});

it("refuses a late ballot before the browser runs the deadline timer", async () => {
  const expired = { ...examples[1], closesAt: Date.now() };
  const stale = demoCommunity([expired], profiles, "Mina");
  expect(await stale.vote(expired.id, "Aye", signal)).toBeNull();
});

it("closes a council vote as soon as the last councillor votes", async () => {
  const data = demoEdition(true);
  const council = data.stories.find((s) => s.id === 133)!;
  const last = demoCommunity(
    [{ ...council, yes: 6, no: 6 }],
    data.profiles,
    "Finn",
  );
  expect(await last.vote(council.id, "Nay", signal)).toMatchObject({
    status: "Rejected",
    yes: 6,
    no: 7,
  });
});
