import { useFeedHeights } from "../hooks/useFeedHeights";
import { batchSize } from "./LoadMore";
import "./feed-heights.css";
import { memo, useLayoutEffect, useMemo, useRef } from "react";
import type { Edition } from "../hooks/useEdition";
import type { homeFeed } from "../model/homeFeed";
import { Post } from "./Post";
import type { WriterActions } from "./FollowAuthor";
import { FeedMotion, type FeedMotionModel } from "./FeedMotion";

type FeedModel = FeedMotionModel & {
  community: Pick<Edition["community"], "likePost" | "savePost">;
};

const MotionRow = memo(FeedMotion);
const PostRow = memo(Post);

export function FeedEntries({
  edition,
  entries,
}: {
  edition: FeedModel & {
    community: Pick<Edition["community"], "stories" | "followWriter">;
  };
  entries: ReturnType<typeof homeFeed>;
}) {
  // Closing a dialog or loading another batch shouldn't rebuild earlier rows.
  // Read only event handlers through the ref. All values used while rendering
  // (including link availability) stay explicit dependencies.
  const latest = useRef(edition);
  useLayoutEffect(() => {
    latest.current = edition;
  }, [edition]);
  const { section, filedMotion, href, canLink, focusFeed } = edition.nav;
  const { me, name } = edition.community;
  useFeedHeights(entries, me, batchSize);
  const writer = useMemo<WriterActions>(
    () => ({
      writerId: me.id,
      following: me.authors,
      onFollow: (id) => latest.current.community.followWriter(id),
    }),
    [me.id, me.authors],
  );
  const rows = useMemo<FeedModel>(
    () => ({
      nav: {
        section,
        guestReply: name
          ? undefined
          : (...args) => latest.current.nav.guestReply?.(...args),
        filedMotion,
        href,
        canLink,
        focusFeed,
        show: (...args) => latest.current.nav.show(...args),
        say: (...args) => latest.current.nav.say(...args),
        openPage: (...args) => latest.current.nav.openPage(...args),
      },
      community: {
        me,
        name,
        likePost: (id) => latest.current.community.likePost(id),
        savePost: (id) => latest.current.community.savePost(id),
        saveMotion: (id) => latest.current.community.saveMotion(id),
        followGroup: (id) => latest.current.community.followGroup(id),
        take: (...args) => latest.current.community.take(...args),
      },
      write: (...args) => latest.current.write(...args),
    }),
    [section, filedMotion, href, canLink, focusFeed, me, name],
  );

  return entries.map((entry) =>
    entry.kind === "motion" ? (
      <MotionRow
        key={`motion-${entry.item.id}`}
        story={entry.item}
        edition={rows}
      />
    ) : (
      <PostRow
        key={`post-${entry.item.id}`}
        post={entry.item}
        stories={edition.community.stories}
        view="stream"
        writer={writer}
        nav={rows.nav}
        liked={me.liked}
        saved={me.savedPosts}
        onLike={rows.community.likePost}
        onSave={rows.community.savePost}
      />
    ),
  );
}
