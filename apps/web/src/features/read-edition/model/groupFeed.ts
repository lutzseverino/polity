import type { PersonalPost } from "./posts";
import type { Story } from "./ballot";
import type { GroupView } from "./navigation";

type Dispatch =
  | { kind: "decision" | "proceeding"; entry: Story }
  | { kind: "post"; entry: PersonalPost };

// A citation must be visible here, but never puts a profile post in a group.
export function groupDispatches(
  open: Story[],
  decisions: Story[],
  posts: PersonalPost[],
  section?: GroupView,
  followed: readonly string[] = [],
) {
  if (section === "government" || section === "votes") return [];
  const items: Dispatch[] = decisions.map((entry) => ({
    kind: "decision",
    entry,
  }));
  if (section === "record") return items;
  const visible = new Set([...open, ...decisions].map((s) => s.id));
  const groupId = (open[0] ?? decisions[0])?.groupId;
  for (const entry of posts) {
    const belongs =
      groupId !== undefined &&
      entry.groupId === groupId &&
      (entry.linked === undefined || visible.has(entry.linked));
    if (belongs) items.push({ kind: "post", entry });
  }
  // Give followed writers one week of priority without burying new
  // group business beneath an old archive of their work.
  const authors = new Set(followed);
  const rank = (item: Dispatch) =>
    item.entry.createdAt +
    (item.kind === "post" && authors.has(item.entry.writerId)
      ? 7 * 24 * 60 * 60 * 1000
      : 0);
  items.sort((a, b) => rank(b) - rank(a));
  // Leave room for a voice from the group between consecutive ballots.
  for (let i = 1; i < open.length; i++)
    items.splice(2 * i - 1, 0, { kind: "proceeding", entry: open[i] });
  return items;
}
