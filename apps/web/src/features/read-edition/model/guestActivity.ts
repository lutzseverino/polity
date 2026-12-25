import type { Byline, PersonalPost } from "./posts";
import { isElector, type Reader, type Story } from "./ballot";

function union<T>(a: T[], b: T[]) {
  return [...new Set([...a, ...b])];
}

// The most recent guest opinion supersedes a profile's old opinion. Both have
// already been applied to the public count. A byline change requires explicit consent.
export function claimGuestActivity(
  guest: Reader,
  profile: Reader,
  stories: Story[],
  posts: PersonalPost[],
  claimAs?: Byline,
  accountName = "",
) {
  const takes = { ...profile.takes };
  const mergedStories = stories.map((story) => {
    const side = guest.takes[story.id];
    const previous = profile.takes[story.id];
    // Guest reactions are already included in the public totals. Once a
    // voting right is known, this person participates only in the ballot.
    const elector = isElector(story, accountName);
    if (elector) delete takes[story.id];
    else if (side) takes[story.id] = side;
    const remove = elector ? [side, previous] : side ? [previous] : [];
    if (!remove.some(Boolean)) return story;
    return {
      ...story,
      publicYes:
        story.publicYes - remove.filter((value) => value === "Aye").length,
      publicNo:
        story.publicNo - remove.filter((value) => value === "Nay").length,
    };
  });
  const reader: Reader = {
    ...profile,
    requests: profile.requests,
    saved: union(guest.saved, profile.saved),
    savedPosts: union(guest.savedPosts, profile.savedPosts),
    liked: union(guest.liked, profile.liked),
    following: union(guest.following, profile.following),
    authors: union(guest.authors, profile.authors),
    takes,
  };
  return {
    reader,
    stories: mergedStories,
    posts: posts.map((post) => {
      const likedTwice =
        guest.liked.includes(post.id) && profile.liked.includes(post.id);
      const merged = likedTwice ? { ...post, likes: post.likes - 1 } : post;
      return claimAs && post.writerId === guest.id && !post.shareable
        ? { ...merged, ...claimAs }
        : merged;
    }),
  };
}
