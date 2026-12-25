import { focusDiscussion } from "../../hooks/focus";
import { isElector, type Story } from "../../model/ballot";
import { MotionByline } from "../MotionByline";
import { EditionLink } from "../EditionLink";
import { Motion } from "../Motion";
import { headlineSize } from "../../model/excerpt";
import { FollowButton } from "../FollowButton";
import { AppButton as Button } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import { Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight, Check, SquarePen } from "lucide-react";
import { Seal } from "../Seal";

import { type Edition } from "../../hooks/useEdition";

export type FeedMotionModel = Pick<Edition, "write"> & {
  nav: Pick<
    Edition["nav"],
    | "guestReply"
    | "section"
    | "show"
    | "canLink"
    | "href"
    | "openPage"
    | "say"
    | "focusFeed"
    | "filedMotion"
  >;
  community: Pick<
    Edition["community"],
    "name" | "me" | "take" | "followGroup" | "saveMotion"
  >;
};

export function FeedMotion({
  story: m,
  edition,
  expanded = false,
}: {
  expanded?: boolean;
  story: Story;
  edition: FeedMotionModel;
}) {
  const { show, filedMotion } = edition.nav;
  const { name } = edition.community;
  const { write } = edition;
  const elector = isElector(m, name);
  const headingId = expanded ? "motion-heading" : `title${m.id}`;
  const awaitingFirstVote =
    !expanded &&
    m.id === filedMotion &&
    m.status === "Open" &&
    !m.vote &&
    elector;
  return (
    <article
      tabIndex={-1}
      id={`m${m.id}`}
      data-headline={headlineSize(m.title)}
      data-final={m.status !== "Open"}
      aria-labelledby={headingId}
      className="motion-article"
    >
      {awaitingFirstVote && (
        <div className="filing-confirmation">
          <span>
            <Check aria-hidden="true" />
            <Trans>Motion filed</Trans>
          </span>
          <Button id={`vote-${m.id}`} onClick={() => show("ballot", m.id)}>
            <Trans>Cast your vote</Trans>
            <ArrowRight aria-hidden="true" />
          </Button>
        </div>
      )}
      <GroupCredit story={m} edition={edition} expanded={expanded} />
      <Motion
        view={expanded ? "detail" : "feed"}
        headingId={headingId}
        story={m}
        nav={edition.nav}
        community={edition.community}
        eligible={elector}
        onVote={awaitingFirstVote ? undefined : (id) => show("ballot", id)}
        onReply={() =>
          expanded ? focusDiscussion("motion") : show("reply", m.id)
        }
        tools={
          <Button
            id={`borrow-${m.id}`}
            onClick={(event) => {
              // Safari can leave focus on a previous action after a pointer click.
              event.currentTarget.focus({ preventScroll: true });
              write({ draft: m.title, source: m.group });
            }}
          >
            <SquarePen />
            <Trans>Copy to draft</Trans>
          </Button>
        }
      />
    </article>
  );
}

export function GroupCredit({
  story: m,
  edition,
  expanded = false,
  suggestion = false,
}: {
  story: Story;
  edition: FeedMotionModel;
  expanded?: boolean;
  suggestion?: boolean;
}) {
  const { t } = useLingui();
  const { section, focusFeed, say } = edition.nav;
  const { me, followGroup } = edition.community;
  const followed = me.following.includes(m.groupId);
  return (
    <div className="source">
      <div className="group-credit">
        <EditionLink
          anchorId={`group-${m.id}`}
          className="by"
          nav={edition.nav}
          page="group"
          id={m.groupId}
        >
          <Seal name={m.group} mono />
          <b>{m.group}</b>
        </EditionLink>
        {suggestion ? (
          <AppText as="small" variant="editionNote">
            {m.title}
          </AppText>
        ) : (
          <MotionByline story={m} nav={edition.nav} />
        )}
        <FollowButton
          label={followed ? t`Following ${m.group}` : t`Follow ${m.group}`}
          followed={followed}
          onFollow={() => {
            followGroup(m.groupId);
            if (!edition.community.name) return;
            if (
              suggestion ||
              (!expanded && followed && section === "Following")
            )
              focusFeed();
            say(followed ? t`Unfollowed ${m.group}` : t`Following ${m.group}`);
          }}
        />
      </div>
    </div>
  );
}
