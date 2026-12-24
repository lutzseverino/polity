import { useMotionLabels } from "./useMotionLabels";
import { isMember, isElector } from "../model/ballot";
import { Plural, Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight } from "lucide-react";
import { useId, type ReactElement, type ReactNode } from "react";

import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import { Seal } from "../edition/brand";
import type { Edition } from "../hooks/useEdition";
import { RelativeTime } from "./RelativeTime";
import { EditionLink, type ItemLink as DeskLink } from "./EditionLink";

type DeskModel = Pick<Edition, "draft" | "reason" | "write" | "writePost"> & {
  nav: DeskLink["nav"] & Pick<Edition["nav"], "show" | "front" | "focusFeed">;
  community: Pick<
    Edition["community"],
    "me" | "name" | "stories" | "posts" | "hasDraft"
  >;
};

function DeskSection({
  heading,
  action,
  empty,
  children,
}: {
  heading: string;
  action: ReactNode;
  empty: string;
  children: ReactElement[];
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId}>
      <div className="desk-index">
        <AppText as="h3" variant="edition" id={headingId}>
          {heading}
        </AppText>
        {action}
      </div>
      {children.length ? (
        <ul>{children}</ul>
      ) : (
        <AppText variant="edition">{empty}</AppText>
      )}
    </section>
  );
}

function DeskEntry({
  title,
  detail,
  ...link
}: DeskLink & { title: string; detail: ReactNode }) {
  return (
    <li>
      <EditionLink {...link} className="desk-entry">
        {link.page === "group" && <Seal name={title} mono />}
        <span>
          <b>{title}</b>
          <AppText as="small" variant="edition">
            {detail}
          </AppText>
        </span>
        <ArrowRight aria-hidden="true" />
      </EditionLink>
    </li>
  );
}

export function YourDesk({ edition }: { edition: DeskModel }) {
  const { t } = useLingui();
  const { nav, draft, reason, write, writePost } = edition;
  const { me, name, posts, stories, hasDraft } = edition.community;
  const motions = stories.filter((story) => isMember(story, name));
  const groups = [
    ...new Set([...motions.map((m) => m.groupId), ...me.following]),
  ]
    .map((groupId) => stories.filter((story) => story.groupId === groupId))
    .filter((entries) => entries.length > 0);
  const published = posts.filter((post) => post.writerId === me.id);
  const opinions = stories.flatMap((story) => {
    const take = me.takes[story.id];
    return take ? [{ story, take }] : [];
  });
  const { status, side, verdict } = useMotionLabels();
  return (
    <section className="your-desk">
      <header>
        <AppText as="h2" variant="edition">
          <Trans>Your desk</Trans>
        </AppText>
        {name && published.length ? (
          <EditionLink nav={nav} page="author" id={me.id}>
            <Trans>Posts by {name}</Trans> <ArrowRight aria-hidden="true" />
          </EditionLink>
        ) : (
          <AppText variant="edition">{name || t`Guest · Until reload`}</AppText>
        )}
      </header>
      <DeskSection
        heading={t`Opinions`}
        action={
          <AppButton
            onClick={() => {
              nav.front("Open votes");
              nav.focusFeed();
            }}
          >
            <Trans>Browse open votes</Trans>
          </AppButton>
        }
        empty={t`Answer a reader poll to see your opinion here.`}
      >
        {opinions.map(
          ({ story: { id, title, group, status: result }, take }) => {
            const open = result === "Open";
            const opinion = open ? side[take] : verdict[take];
            return (
              <DeskEntry
                key={id}
                nav={nav}
                page={open ? "story" : "decision"}
                id={id}
                title={title}
                detail={
                  <>
                    {group} · {status[result]} · <strong>{opinion}</strong>
                  </>
                }
              />
            );
          },
        )}
      </DeskSection>
      <DeskSection
        heading={t`Groups`}
        action={
          <AppButton onClick={() => nav.show("search")}>
            <Trans>Find a group</Trans>
          </AppButton>
        }
        empty={t`Follow a group or post a motion to start your own.`}
      >
        {groups.map((entries) => {
          const { group, groupId } = entries[0];
          return (
            <DeskEntry
              key={groupId}
              nav={nav}
              page="group"
              id={groupId}
              title={group}
              detail={
                <>
                  {isMember(entries[0], name) ? t`Member` : t`Following`} ·{" "}
                  <Plural
                    value={entries.length}
                    one="# motion"
                    other="# motions"
                  />
                </>
              }
            />
          );
        })}
      </DeskSection>
      <DeskSection
        heading={t`Published posts`}
        action={
          hasDraft ? (
            <AppButton onClick={() => writePost()}>
              <Trans>Continue your post</Trans>
            </AppButton>
          ) : (
            <EditionLink nav={nav} page="backchat">
              <Trans>Posts and articles</Trans>
            </EditionLink>
          )
        }
        empty={t`No posts or articles yet.`}
      >
        {published.map(({ id, title, body, createdAt }) => (
          <DeskEntry
            key={id}
            nav={nav}
            page="post"
            id={id}
            title={
              title || (body.length > 140 ? body.slice(0, 140) + "…" : body)
            }
            detail={
              <>
                {title ? t`Article` : t`Post`} ·{" "}
                <RelativeTime createdAt={createdAt} />
              </>
            }
          />
        ))}
      </DeskSection>
      <DeskSection
        heading={t`Motions`}
        action={
          <AppButton onClick={() => write()}>
            {draft || reason ? t`Continue proposal` : t`Propose a rule`}
          </AppButton>
        }
        empty={t`You haven’t put a rule to a vote yet.`}
      >
        {motions.map((story) => (
          <DeskEntry
            key={story.id}
            nav={nav}
            page={story.status === "Open" ? "story" : "decision"}
            id={story.id}
            title={story.title}
            detail={
              <>
                {story.group} · {status[story.status]} ·{" "}
                {story.vote ? (
                  <Trans>You voted {side[story.vote]}</Trans>
                ) : story.status === "Open" && isElector(story, name) ? (
                  <strong>
                    <Trans>Awaiting your vote</Trans>
                  </strong>
                ) : (
                  <Trans>View details</Trans>
                )}
              </>
            }
          />
        ))}
      </DeskSection>
    </section>
  );
}
