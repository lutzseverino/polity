import { LoadMore, batchSize } from "./LoadMore";
import { Plural, Trans } from "@lingui/react/macro";
import { ArrowRight } from "lucide-react";
import { AppText } from "@/components/app/AppText";
import type { Edition } from "../hooks/useEdition";
import { groupDispatches } from "../model/groupFeed";
import type { Story } from "../model/ballot";
import { EditionLink, type LinkNavigation } from "./EditionLink";
import { Proceeding } from "./Proceedings";
import { Post } from "./Post";

export type StreamProps = Pick<Edition, "readingDepth" | "rememberDepth"> & {
  nav: LinkNavigation & Pick<Edition["nav"], "show">;
  community: Pick<
    Edition["community"],
    | "name"
    | "me"
    | "posts"
    | "take"
    | "likePost"
    | "savePost"
    | "saveMotion"
    | "followWriter"
  >;
  filedMotion?: number;
  section?: Edition["nav"]["groupView"];
  onVote: (id: number) => void;
};
export function GroupStream({
  afterOpen,
  interlude,
  groupId,
  open,
  decisions,
  nav,
  community,
  onVote,
  section,
  filedMotion,
  readingDepth,
  rememberDepth,
}: StreamProps & {
  afterOpen?: React.ReactNode;
  interlude?: React.ReactNode;
  groupId: string;
  open: Story[];
  decisions: Story[];
}) {
  const motions = [...open, ...decisions];
  const viewer = community.name;
  const dispatches = groupDispatches(
    open,
    decisions,
    community.posts,
    section,
    community.me.authors,
  );
  const key = groupId + "-" + (section ?? "feed");
  const limit = readingDepth[key] ?? batchSize;
  const next = dispatches[limit];
  const proceeding = (story: Story, lead: boolean) => (
    <Proceeding
      story={story}
      key={`motion-${story.id}`}
      nav={nav}
      lead={lead}
      filed={filedMotion === story.id}
      viewer={viewer}
      onVote={onVote}
      community={community}
    />
  );
  const visible = dispatches.slice(0, limit);
  // On a phone give the first few stories room before the public gallery
  // and office directory. Keep both out of the story count.
  const split = interlude ? 3 : visible.length;
  const stories = (items: typeof dispatches) =>
    items.length > 0 && (
      <ul className="group-dispatches">
        {items.map((item) =>
          item.kind === "post" ? (
            <Post
              view="group"
              writer={{
                writerId: community.me.id,
                following: community.me.authors,
                onFollow: community.followWriter,
              }}
              key={`p${item.entry.id}`}
              post={item.entry}
              stories={motions}
              nav={nav}
              liked={community.me.liked}
              saved={community.me.savedPosts}
              onLike={community.likePost}
              onSave={community.savePost}
            />
          ) : (
            proceeding(item.entry, false)
          ),
        )}
      </ul>
    );
  const featured = section ? open : open.slice(0, 1);
  return (
    <div className="group-column group-stream" data-print="column">
      {(section === "votes" || (!section && open.length > 0)) && (
        <section aria-labelledby="group-open">
          <AppText
            as="h3"
            variant="editionHeading"
            className="group-heading"
            id="group-open"
          >
            {!section && open.length > 1 && !filedMotion ? (
              <Trans>Latest motion</Trans>
            ) : (
              <Trans>Open motions</Trans>
            )}
          </AppText>
          {featured.length ? (
            <ul className="group-motions">
              {featured.map((story, i) => proceeding(story, i === 0))}
            </ul>
          ) : (
            <AppText variant="editionCaption" className="group-note">
              <Trans>No motions are open for voting.</Trans>
            </AppText>
          )}
          {featured.length < open.length && (
            <EditionLink
              id={groupId}
              groupView="votes"
              page="group"
              nav={nav}
              anchorId="see-open"
            >
              <Plural
                value={open.length}
                one="See # open motion"
                other="See all # open motions"
              />
              <ArrowRight aria-hidden="true" />
            </EditionLink>
          )}
        </section>
      )}
      {open.length > 0 && afterOpen}
      {(section === "record" || dispatches.length > 0) && (
        <section aria-labelledby="group-archive">
          <AppText
            as="h3"
            variant="editionHeading"
            className="group-heading"
            id="group-archive"
          >
            {section === "record" ||
            dispatches.every((d) => d.kind === "decision") ? (
              <Trans>Public record</Trans>
            ) : (
              <Trans>Latest from the group</Trans>
            )}
          </AppText>
          {!section && !open.length && (
            <AppText variant="editionCaption" className="group-note">
              <Trans>No motions are open for voting.</Trans>
            </AppText>
          )}
          {!dispatches.length && (
            <AppText variant="editionCaption" className="group-note">
              <Trans>Decisions will appear here as votes close.</Trans>
            </AppText>
          )}
          {stories(visible.slice(0, split))}
          {interlude}
          {stories(visible.slice(split))}
          {next ? (
            <LoadMore
              firstNew={`${next.kind}-${next.entry.id}`}
              onMore={() => rememberDepth(key, limit + batchSize)}
            />
          ) : (
            dispatches.length > batchSize && (
              <AppText variant="editionCaption" className="group-note">
                <Trans>You’ve reached the beginning of the record.</Trans>
              </AppText>
            )
          )}
        </section>
      )}
      {!open.length && afterOpen}
      {!dispatches.length && interlude}
    </div>
  );
}
