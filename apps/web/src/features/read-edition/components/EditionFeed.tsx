import type { Section } from "../model/navigation";
import { FeedSlot } from "./FeedSlot";
import { FeedFilter } from "./FeedFilter";
import { LoadMore, batchSize } from "./LoadMore";
import { useSectionLabels } from "../hooks/useSectionLabels";
import { FeedEntries } from "./FeedEntries";
import { FeedComposer, type ComposerModel } from "./FeedComposer";
import { selectFeed } from "../model/homeFeed";

import { GroupCredit, type FeedMotionModel } from "./FeedMotion";

import { AppButton as Button } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import { Trans, useLingui, Plural } from "@lingui/react/macro";
import { ArrowRight, X } from "lucide-react";
import { type Edition } from "../hooks/useEdition";

type EditionFeedModel = FeedMotionModel &
  ComposerModel &
  Pick<Edition, "writePost" | "readingDepth" | "rememberDepth"> & {
    nav: Pick<Edition["nav"], "filter" | "front" | "page" | "returnAnchor">;
    community: Pick<
      Edition["community"],
      | "likePost"
      | "savePost"
      | "followWriter"
      | "posts"
      | "stories"
      | "pendingEdit"
    >;
  };
type FeedProps = {
  edition: EditionFeedModel;
  rail: React.ReactNode;
};

export function EditionFeed(props: FeedProps) {
  const { nav, readingDepth } = props.edition;
  const { section, filter, page } = nav;
  const depthKey = `index:${section}:${filter}`;
  // Retain one expanded feed only across visits to its stories. Short feeds,
  // unrelated destinations and direct links don't need a background copy.
  const reading =
    page === "story" ||
    page === "reply" ||
    page === "post" ||
    page === "decision";
  if (page && !(reading && readingDepth[depthKey] > batchSize)) return null;
  return (
    <FeedSlot visible={!page}>
      <FeedContents {...props} depthKey={depthKey} />
    </FeedSlot>
  );
}

function FeedContents({
  edition,
  rail,
  depthKey,
}: FeedProps & { depthKey: string }) {
  const { t } = useLingui();
  const { section, filter: filterId, front, focusFeed } = edition.nav;
  const label = useSectionLabels()[section];
  const { me, posts, stories, pendingEdit } = edition.community;
  const { readingDepth, rememberDepth } = edition;

  const { home, filter, entries, due, articles, notes, motions } = selectFeed({
    section,
    filterId,
    stories,
    posts,
    me,
    viewer: edition.community.name,
  });
  // Filing a motion inside a group can push its original link past the
  // last loaded row. Render through that link before Back restores focus.
  const anchor = edition.nav.returnAnchor;
  const origin = anchor?.startsWith("group-")
    ? entries.findIndex(
        (entry) =>
          entry.kind === "motion" && `group-${entry.item.id}` === anchor,
      )
    : -1;
  const end = Math.max(readingDepth[depthKey] ?? batchSize, origin + 1);
  const next = entries[end];
  return (
    <div className="columns">
      <main
        id="reading"
        tabIndex={-1}
        aria-label={home ? t`Home feed` : filter || label}
      >
        <AppText as="h1" variant="edition" className="sr-only">
          {filter || label}
        </AppText>
        <span className="sr-only" role="status">
          {filter || label}
          {motions > 0 && (
            <>
              {" "}
              · <Plural value={motions} one="# motion" other="# motions" />
            </>
          )}
          {notes > 0 && (
            <>
              {" "}
              · <Plural value={notes} one="# post" other="# posts" />
            </>
          )}
          {articles > 0 && (
            <>
              {" "}
              · <Plural value={articles} one="# article" other="# articles" />
            </>
          )}
          {entries.length === 0 && (
            <>
              {" "}
              · <Trans>No stories yet.</Trans>
            </>
          )}
        </span>
        {home && (
          <>
            <FeedComposer edition={edition} />
            <FeedFilter
              onHelp={() => edition.nav.show("help")}
              section={section}
              onChange={(choice) => front(choice, "", undefined, "replace")}
            />
          </>
        )}
        {due.length > 0 && (
          <Button
            className="due-shortcut"
            id="votes-due"
            onClick={() => front("Open votes")}
          >
            <span>
              <Plural
                value={due.length}
                one="Your vote is due"
                other="# votes due"
              />
            </span>
            <span>{due.length === 1 ? due[0].group : t`Open votes`}</span>
            <ArrowRight aria-hidden="true" />
          </Button>
        )}
        {pendingEdit && (
          <Button
            className="desk-shortcut"
            onClick={() =>
              edition.nav.openPage(pendingEdit.page, pendingEdit.id)
            }
          >
            <Trans>Resume unsaved edit</Trans> <ArrowRight />
          </Button>
        )}
        {section === "Saved" && (
          <Button
            id="desk-from-saved"
            className="desk-shortcut"
            onClick={() => edition.nav.openPage("desk")}
          >
            <Trans>Your desk · Posts and opinions</Trans> <ArrowRight />
          </Button>
        )}
        {filter && (
          <Button
            className="outline"
            aria-label={t`Clear group filter for ${filter}`}
            onClick={() => {
              front();
              focusFeed();
            }}
          >
            <Trans>{filter} · All motions</Trans>
            <X />
          </Button>
        )}
        {!entries.length && (
          <div className="empty">
            <AppText as="h2" variant="editionSection">
              <EmptyMessage section={section} />
            </AppText>
            {section === "Following" && stories.length > 0 && (
              <div className="suggested-groups">
                {[...new Set(stories.map((s) => s.groupId))]
                  .slice(0, 3)
                  .map((groupId) => {
                    const story = stories.find(
                      (item) => item.groupId === groupId,
                    );
                    return (
                      story && (
                        <GroupCredit
                          key={groupId}
                          edition={edition}
                          story={story}
                          suggestion
                        />
                      )
                    );
                  })}
              </div>
            )}
            {(section !== "Home" || filter) && (
              <Button
                className="solid"
                onClick={() => {
                  front();
                  focusFeed();
                }}
              >
                <Trans>Back to Home</Trans>
              </Button>
            )}
          </div>
        )}
        <FeedEntries edition={edition} entries={entries.slice(0, end)} />
        {next && (
          <LoadMore
            firstNew={`${next.kind === "motion" ? "headline" : "post"}-${next.item.id}`}
            onMore={() => rememberDepth(depthKey, end + batchSize)}
          />
        )}
      </main>
      {rail}
    </div>
  );
}

function EmptyMessage({ section }: { section: Section }) {
  const { t } = useLingui();
  const messages: Record<Section, string> = {
    Following: t`Follow groups and writers to see their updates. Joining a group doesn’t automatically follow it.`,
    Saved: t`Save a motion, post or article to read it later.`,
    Home: t`No stories yet.`,
    Articles: t`No articles yet.`,
    Posts: t`No posts yet.`,
    Motions: t`No motions yet.`,
    Results: t`No decisions yet.`,
    "Open votes": t`No votes are open.`,
  };
  return messages[section];
}
