import type { Story } from "./ballot";
import type { PersonalPost } from "./posts";
const reservedNames = new Set(["guest", "you", "reader", "__proto__"]);
export function nameTaken(
  name: string,
  profiles: Record<string, unknown>,
  stories: Story[],
  posts: PersonalPost[],
  extraNames: string[],
) {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return false;
  const bylines = [...stories, ...posts].flatMap((item) => [
    item.author,
    ...item.replies.map((r) => r.author),
  ]);
  const members = stories.flatMap((m) => m.members ?? []);
  return (
    reservedNames.has(normalized) ||
    [...extraNames, ...bylines, ...members, ...Object.keys(profiles)].some(
      (other) => other.toLowerCase() === normalized,
    )
  );
}
