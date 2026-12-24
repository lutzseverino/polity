import { closingIn } from "./time";
import { measureText } from "./writing";
import type { Story } from "./ballot";

export type Proposal = {
  draft: string;
  reason: string;
  source: string;
  group: string;
  council?: boolean;
  // Undefined until the writer explicitly starts naming a new group.
  newGroupName?: string;
  polled: boolean;
  draftCount: [string, string];
  count: [number, number] | null;
};

export type ProposalField = "rule" | "case";

export function measureProposal({
  draft,
  reason,
}: Pick<Proposal, "draft" | "reason">) {
  const rule = measureText(draft, 180);
  const explanation = measureText(reason, 400);
  return {
    rule,
    explanation,
    ready: !!draft.trim() && !rule.excess && !explanation.excess,
  };
}

export type ProposalSeed = Partial<
  Pick<Proposal, "draft" | "source" | "group" | "newGroupName" | "council">
>;

export function startProposal(draft = "", source = "", group = ""): Proposal {
  return {
    draft,
    source,
    reason: "",
    group,
    polled: false,
    draftCount: ["", ""],
    count: null,
  };
}

export type ProposalAction =
  | { type: "reset" }
  | ({ type: "start" } & ProposalSeed)
  | {
      type: "edit";
      changes: Partial<Pick<Proposal, "draft" | "reason" | "source">>;
    }
  | { type: "preview" }
  | { type: "replies"; values: [string, string] }
  | { type: "tally"; count: [number, number] }
  | { type: "group"; group: string; council?: boolean }
  | { type: "nameGroup"; value: string };

export function reviseProposal(
  proposal: Proposal,
  action: ProposalAction,
): Proposal {
  switch (action.type) {
    case "reset":
      return startProposal();
    case "start":
      return {
        ...startProposal(action.draft, action.source, action.group),
        newGroupName: action.newGroupName,
        council: action.council,
      };
    case "edit":
      return {
        ...proposal,
        ...action.changes,
        polled: false,
        draftCount: ["", ""],
        count: null,
      };
    case "preview":
      return { ...proposal, polled: true };
    case "replies":
      return { ...proposal, draftCount: action.values };
    case "tally":
      return { ...proposal, count: action.count };
    case "nameGroup":
      return {
        ...proposal,
        group: "",
        council: false,
        newGroupName: action.value,
      };
    case "group":
      return { ...proposal, group: action.group, council: action.council };
  }
}

export function pollText(
  { draft, reason }: Proposal,
  prompt: string,
  instruction: string,
) {
  return ["Polity • " + prompt, draft.trim(), reason.trim(), instruction]
    .filter(Boolean)
    .join("\n\n");
}

export type MotionDraft = Pick<
  Proposal,
  "draft" | "group" | "source" | "reason" | "council"
> & { groupId?: string };

function ruleKey(text: string) {
  return text
    .normalize("NFC")
    .trim()
    .replace(/\s+/gu, " ")
    .replace(/[.?!]+$/u, "")
    .toLowerCase();
}

// One binding vote per question per group. A closed question may be proposed again.
export function openBallotFor(
  stories: readonly Story[],
  groupId: string | undefined,
  draft: string,
) {
  if (!groupId) return undefined;
  const question = ruleKey(draft);
  return stories.find(
    (story) =>
      story.groupId === groupId &&
      story.status === "Open" &&
      ruleKey(story.title) === question,
  );
}

// Only the question and its provenance cross from an informal poll into a public vote.
export function openMotion(
  p: MotionDraft,
  author: string,
  id: number,
  { groupId, members }: { groupId: string; members: string[] },
): Story {
  if (
    !p.group.trim() ||
    !measureProposal(p).ready ||
    !author ||
    !members.includes(author)
  )
    throw new Error("A motion needs a group, proposal and proposer.");
  return {
    id,
    author,
    members,
    groupId,
    group: p.group.trim(),
    title: p.draft.trim(),
    body: p.reason.trim(),
    source: p.source,
    createdAt: Date.now(),
    status: "Open",
    ...closingIn(Date.now(), 48),
    yes: 0,
    no: 0,
    seats: members.length,
    publicYes: 0,
    publicNo: 0,
    replies: [],
  };
}
