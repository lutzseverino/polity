import type { PersonalPost } from "./posts";
import type { EditionData } from "./community";
import { branchId, officeId } from "./institutions";
import type { Motion } from "./motions";

export type SearchResult = {
  key: string;
  id: number | string;
  title: string;
} & (
  | { page: "author" }
  | {
      page: "group";
      branch?: { id: string; group: string };
      office?: { id: string; group: string; institution: string; role: string };
    }
  | { page: "story" | "decision"; group: string; author: string }
  | { page: "post"; author: string }
);

// Offer a correction only when an exact search comes up empty. A repeated
// character is common on touch keyboards. Avoid changing valid words.
export function searchSuggestion(
  query: string,
  stories: Motion[],
  posts: PersonalPost[],
  charters?: EditionData["charters"],
) {
  const term = query.trim().toLowerCase();
  if (term.length < 4 || term.length > 40) return;
  for (let i = 1; i < term.length; i++) {
    if (term[i] !== term[i - 1]) continue;
    const candidate = term.slice(0, i) + term.slice(i + 1);
    if (searchEdition(candidate, stories, posts, charters).length)
      return candidate;
  }
  // Use only searchable text. A short query can match many unrelated
  // words, so prefer an unambiguous office name and avoid guessing ties.
  const matches = new Set<string>();
  function consider(word: string) {
    if (word.length !== term.length + 1) return;
    for (let i = 0; i < word.length; i++) {
      if (word.slice(0, i) + word.slice(i + 1) === term) {
        matches.add(word);
        return;
      }
    }
  }
  for (const id of new Set(stories.map((story) => story.groupId))) {
    for (const body of charters?.[id]?.institutions ?? []) {
      for (const office of body.offices) consider(office.role.toLowerCase());
    }
  }
  if (!matches.size && term.length >= 5 && /^\p{L}+$/u.test(term)) {
    for (const item of [...stories, ...posts]) {
      const text = (item.title + " " + item.body).toLowerCase();
      for (const word of text.match(/\p{L}+/gu) ?? []) {
        // A prefix also finds plurals, e.g. "spoiler" in "spoilers".
        consider(word.slice(0, term.length + 1));
        if (matches.size > 1) return;
      }
    }
  }
  if (matches.size === 1) return [...matches][0];
}

// Printed motion numbers can be copied straight from the paper. Keep
// ordinary numbers in names like "Flat 6" searchable as words.
export function motionMatcher(
  query: string,
  labels?: Record<Motion["status"], string>,
) {
  const text = query.trim().toLowerCase();
  const number =
    /(?:\bmotion\s*(?:(?:[№#]|no\.?)\s*)?|(?:[№#]|\bno\.?)\s*)(\d+)\b|^(\d+)$/.exec(
      text,
    );
  const id = number ? Number(number[1] ?? number[2]) : undefined;
  const words = (number ? text.replace(number[0], " ") : text)
    .split(/\s+/)
    .filter(Boolean);
  return (motion: Motion) => {
    if (id !== undefined && motion.id !== id) return false;
    if (!words.length) return true;
    const fields = [
      motion.title,
      motion.body,
      motion.group,
      motion.author,
      motion.status,
      labels?.[motion.status],
    ]
      .join(" ")
      .toLowerCase();
    return words.every(
      (word) => word === String(motion.id) || fields.includes(word),
    );
  };
}

export function searchEdition(
  term: string,
  stories: readonly Motion[],
  posts: readonly PersonalPost[],
  charters?: EditionData["charters"],
  labels?: Record<Motion["status"], string>,
): SearchResult[] {
  const matchesMotion = motionMatcher(term, labels);
  const query = term.trim().toLowerCase();
  const matches = (...fields: string[]) =>
    fields.join(" ").toLowerCase().includes(query);
  const direct = new Map<string, SearchResult>();
  const articles: SearchResult[] = [];
  const searchedGroups = new Set<string>();

  function addName(page: "group" | "author", title: string, id: string) {
    const key = `${page}-${id}`;
    if (query && matches(title) && !direct.has(key))
      direct.set(key, { key, page, id, title });
  }

  for (const story of stories) {
    const { id, title, group, groupId, author, status } = story;
    addName("group", group, groupId);
    // Demo charters can cover other editions. Only published offices of
    // groups present here can be opened in this register.
    if (query && charters && !searchedGroups.has(groupId)) {
      searchedGroups.add(groupId);
      for (const institution of charters[groupId]?.institutions ?? []) {
        // An institution is one destination, regardless of its seat count.
        if (matches(institution.name)) {
          const id = branchId(institution);
          const key = `branch-${groupId}:${id}`;
          direct.set(key, {
            page: "group",
            id: groupId,
            key,
            title: institution.name,
            branch: { id, group },
          });
        }
        for (const office of institution.offices) {
          if (!matches(office.holder, office.role)) continue;
          const seat = officeId(office);
          const key = `office-${groupId}:${seat}`;
          direct.set(key, {
            page: "group",
            id: groupId,
            key,
            title: office.holder,
            office: {
              id: seat,
              group,
              institution: institution.name,
              role: office.role,
            },
          });
        }
      }
    }
    if (matchesMotion(story))
      articles.push({
        key: `motion-${id}`,
        page: status === "Open" ? "story" : "decision",
        id,
        title,
        group,
        author,
      });
  }
  for (const { id, title, body, author, writerId } of posts) {
    if (writerId) addName("author", author, writerId);
    if (matches(title, body, author))
      articles.push({
        key: `post-${id}`,
        page: "post",
        id,
        title: title || (body.length > 100 ? body.slice(0, 100) + "…" : body),
        author,
      });
  }
  return [...direct.values(), ...articles];
}
