import type { Story } from "./ballot";
import type { PersonalPost } from "./posts";
export type Destination =
  "story" | "reply" | "decision" | "post" | "group" | "author";

// Link availability comes from the edition being read. Local changes can be
// opened in this tab, but a new tab would only have the published version.
export function publishedLinks(stories: Story[], posts: PersonalPost[]) {
  const keys = new Set<string>();
  const key = (page: Destination, id: number | string, replyId?: number) =>
    replyId === undefined ? `${page}:${id}` : `${page}:${id}/${replyId}`;
  const add = (page: Destination, id: number | string) =>
    keys.add(key(page, id));
  for (const story of stories) {
    if (!story.shareable) continue;
    add("story", story.id);
    add("reply", story.id);
    for (const reply of story.replies)
      if (!reply.sessionOnly) keys.add(key("reply", story.id, reply.id));
    add("group", story.groupId);
    if (story.status !== "Open" && story.decisionShareable !== false)
      add("decision", story.id);
  }
  for (const post of posts) {
    if (!post.shareable) continue;
    add("post", post.id);
    for (const reply of post.replies)
      if (!reply.sessionOnly) keys.add(key("post", post.id, reply.id));
    if (post.writerId) add("author", post.writerId);
  }
  return (page: Destination, id: number | string, replyId?: number) =>
    keys.has(key(page, id, replyId));
}
