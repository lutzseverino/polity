import type { Institution } from "./institutions";
import type { Story } from "./ballot";

// Editorial description of the current charter. Voting rights always come
// from the electorate frozen when each individual motion opened.
export type GroupCharter = {
  purpose: string;
  articles: readonly { subject: string; provision: string }[];
  institutions?: readonly Institution[];
  proposals?: readonly string[];
  standing?: Readonly<Record<string, string>>;
};

// Read the public roll from a direct ballot. The size of an elected
// council says nothing about how many people can vote on a rule.
export function assemblyRoll(stories: readonly Story[]) {
  const direct = stories.filter((s) => s.electorate !== "office_holders");
  const citizenVote = direct.find((s) => s.electorate === "active_members");
  return {
    direct,
    citizens: !!citizenVote,
    voters: (citizenVote ?? direct[0])?.seats,
  };
}

export function governmentRecord(stories: readonly Story[], groupId: string) {
  const entries = stories
    .filter((s) => s.groupId === groupId)
    .sort((a, b) => b.createdAt - a.createdAt);
  const open = entries.filter((s) => s.status === "Open");
  const decisions = entries.filter((s) => s.status !== "Open");
  let latest: { story: Story; reply: Story["replies"][number] } | undefined;
  for (const story of entries) {
    for (const reply of story.replies) {
      if (!latest || reply.createdAt > latest.reply.createdAt)
        latest = { story, reply };
    }
  }
  // An office's seat count cannot stand in for the whole population.
  const population =
    entries.find((s) => s.population !== undefined)?.population ??
    entries.find((s) => !s.electorate && s.members)?.members?.length ??
    entries.find((s) => !s.electorate)?.seats;
  return { open, decisions, latest, population };
}
