import { mainSection, type Section } from "./navigation";
import type { PersonalPost } from "./posts";
import { ballotsFirst, voteDue, type Story, type Reader } from "./ballot";

type Entry =
  { kind: "motion"; item: Story } | { kind: "post"; item: PersonalPost };

// Lead with the day's business, then alternate with writers in publication
// order. Extra entries on either side still belong in the same paged feed.
export function homeFeed(stories: Story[], posts: PersonalPost[]): Entry[] {
  const feed: Entry[] = [];
  for (let i = 0; i < Math.max(stories.length, posts.length); i++) {
    if (stories[i]) feed.push({ kind: "motion", item: stories[i] });
    if (posts[i]) feed.push({ kind: "post", item: posts[i] });
  }
  return feed;
}

type FeedQuery = {
  section: Section;
  filterId?: string;
  stories: Story[];
  posts: PersonalPost[];
  me: Reader;
  viewer: string;
};

export function selectFeed({
  section,
  filterId,
  stories,
  posts,
  me,
  viewer,
}: FeedQuery) {
  const home = mainSection(section) === "Home" && !filterId;
  const writing = posts.filter((post) => {
    if (section === "Saved") return me.savedPosts.includes(post.id);
    if (section === "Following")
      return (
        me.authors.includes(post.writerId) ||
        (post.groupId !== undefined && me.following.includes(post.groupId))
      );
    if (!home) return false;
    return (
      section === "Home" ||
      (section === "Articles" && !!post.title) ||
      (section === "Posts" && !post.title)
    );
  });
  const filter = stories.find((m) => m.groupId === filterId)?.group;
  const matches = stories.filter(
    (m) =>
      (!filterId || m.groupId === filterId) &&
      (section === "Home" ||
        section === "Motions" ||
        (section === "Open votes" && m.status === "Open") ||
        (section === "Results" && m.status !== "Open") ||
        (section === "Following" && me.following.includes(m.groupId)) ||
        (section === "Saved" && me.saved.includes(m.id))),
  );
  const visible =
    section === "Open votes" ? ballotsFirst(matches, viewer) : matches;
  const entries = homeFeed(visible, writing);
  const due =
    !filterId && section === "Home"
      ? stories.filter((m) => voteDue(m, viewer))
      : [];
  const articles = writing.filter((post) => post.title).length;
  return {
    home,
    filter,
    entries,
    due,
    articles,
    notes: writing.length - articles,
    motions: visible.length,
  };
}
