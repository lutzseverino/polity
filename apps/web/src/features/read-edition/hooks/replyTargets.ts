// Shared by the composers and by navigation, undo and submit focus.
export const replyTargets = {
  motion: { composer: "edition-reply", latest: "latest-reply" },
  post: { composer: "post-reply", latest: "latest-post-reply" },
} as const;
