import { Plural, Trans, useLingui } from "@lingui/react/macro";
import { CircleHelp, Feather } from "lucide-react";

import { usePhoneLayout } from "../hooks/useEditionLayout";
import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";

import type { Edition } from "../hooks/useEdition";
import type { Byline, PersonalPost } from "../model/posts";
import { EditablePost, type PostActions } from "./EditablePost";
import { FollowAuthor, type WriterActions } from "./FollowAuthor";
import { WriterDirectory } from "./WriterDirectory";
import { WriterGroups } from "./WriterGroups";
import type { LinkNavigation } from "./EditionLink";
import { Avatar } from "./Avatar";
import { Discussion } from "./Discussion";

type PostPageModel = Pick<Edition, "writePost" | "beginReply"> & {
  nav: LinkNavigation & Pick<Edition["nav"], "say" | "show" | "replyId">;
  community: Pick<
    Edition["community"],
    | "name"
    | "me"
    | "posts"
    | "stories"
    | "charters"
    | "hasDraft"
    | "hasByline"
    | "postEdits"
    | "revisePost"
    | "deletePost"
    | "postDiscussion"
    | "savePost"
    | "likePost"
    | "followWriter"
  >;
};

function uniqueBylines(posts: PersonalPost[]) {
  const writers = new Map<string, Byline>();
  for (const { author, writerId } of posts) {
    if (writerId) writers.set(writerId, { author, writerId });
  }
  return [...writers.values()];
}

export function PostPage({
  edition,
  selected,
  byline,
  onReplyPosted,
}: {
  edition: PostPageModel;
  selected?: PersonalPost;
  byline?: Byline;
  onReplyPosted: () => void;
}) {
  const { t } = useLingui();
  const { nav, community } = edition;
  const mobile = usePhoneLayout();
  const { name, me } = community;
  const posts = byline
    ? community.posts.filter((post) => post.writerId === byline.writerId)
    : community.posts;
  const writer: WriterActions = {
    writerId: me.id,
    following: me.authors,
    onFollow: community.followWriter,
  };
  const postActions: PostActions = {
    stories: community.stories,
    postEdits: community.postEdits,
    onRevise: (id, changes) => {
      community.revisePost(id, changes);
      nav.say(t`Post updated`, "announce");
    },
    liked: me.liked,
    saved: me.savedPosts,
    onLike: community.likePost,
    onSave: community.savePost,
  };

  function remove(post: PersonalPost) {
    community.deletePost(post);
    if (selected || (byline && posts.length === 1)) {
      // Back must not reopen a post or last byline that no longer exists.
      nav.openPage("backchat", undefined, { replace: true });
      return;
    }
    const index = posts.indexOf(post);
    const next = posts[index + 1] ?? posts[index - 1];
    const target = next ? `backchat-post-${next.id}` : "backchat-heading";
    requestAnimationFrame(() => document.getElementById(target)?.focus());
  }

  function renderPost(post: PersonalPost) {
    return (
      <EditablePost
        key={post.id}
        post={post}
        nav={nav}
        view={selected ? "detail" : byline ? "author" : "feed"}
        writer={writer}
        editable={!!name && post.writerId === me.id}
        onDelete={() => remove(post)}
        {...postActions}
      />
    );
  }

  if (selected) {
    const { submit, ...thread } = community.postDiscussion(selected);
    return (
      <div className="edition-story backchat-detail" key={selected.id}>
        {renderPost(selected)}
        <Discussion
          onSignUp={(id) => edition.beginReply("post", selected.id, id)}
          kind="post"
          threadId={selected.id}
          linkedReplyId={nav.replyId}
          replies={selected.replies}
          name={name}
          {...thread}
          onEditReply={(index, text) => {
            thread.onEditReply(index, text);
            nav.say(t`Reply updated`, "announce");
          }}
          hasByline={community.hasByline}
          nav={nav}
          onSubmit={() => {
            submit();
            onReplyPosted();
          }}
        />
      </div>
    );
  }

  const bylines = byline ? [] : uniqueBylines(posts);
  const showDirectory = bylines.length > 0;
  return (
    <section
      className="backchat-page"
      aria-labelledby="backchat-heading"
      data-directory={showDirectory}
    >
      <div className="backchat-banner">
        {byline && <Avatar name={byline.author} />}
        <div className={mobile && !byline ? "backchat-mast" : undefined}>
          {byline && (
            <AppText as="small" className="backchat-kind" variant="editionNote">
              <Trans>Byline</Trans>
            </AppText>
          )}
          <div className="backchat-mast">
            <AppText
              as="h2"
              variant="editionSection"
              id="backchat-heading"
              tabIndex={-1}
            >
              {byline?.author || <Trans>Posts and articles</Trans>}
              {!byline && !mobile && <span aria-hidden="true">✦</span>}
            </AppText>
            {byline && <FollowAuthor byline={byline} {...writer} />}
          </div>
          {!byline && mobile && (
            <AppButton aria-haspopup="dialog" onClick={() => nav.show("help")}>
              <CircleHelp />
              <Trans>How it works</Trans>
            </AppButton>
          )}
          {byline && (
            <AppText variant="edition">
              <Plural
                value={posts.length}
                one="# public post"
                other="# public posts"
              />
            </AppText>
          )}
        </div>
        {!mobile && byline && byline.writerId === me.id && (
          <AppButton
            className="solid backchat-write"
            onClick={() => edition.writePost()}
          >
            <Feather />
            {community.hasDraft ? (
              <Trans>Continue your post</Trans>
            ) : (
              <Trans>Write a post</Trans>
            )}
          </AppButton>
        )}
      </div>
      {byline && (
        <WriterGroups
          writerId={byline.writerId}
          posts={posts}
          stories={community.stories}
          charters={community.charters}
          nav={nav}
        />
      )}
      <div className="backchat-columns">
        <div>
          {posts.map(renderPost)}
          {!posts.length && (
            <AppText className="backchat-empty" variant="edition">
              {byline ? (
                <Trans>No public posts yet.</Trans>
              ) : (
                <Trans>Start the conversation with a post of your own.</Trans>
              )}
            </AppText>
          )}
        </div>
        {showDirectory && (
          <WriterDirectory authors={bylines} nav={nav} {...writer} />
        )}
      </div>
    </section>
  );
}
