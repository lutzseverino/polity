import { BallotDeadline } from "./BallotDeadline";
import { useLayoutEffect, useRef } from "react";
import { useNavigationHeight } from "../hooks/useNavigationHeight";
import { useSingleColumn, usePhoneLayout } from "../hooks/useEditionLayout";
import { Plural, Trans, useLingui } from "@lingui/react/macro";
import { GroupContext, OfficeHolders } from "./GroupContext";
import { GroupPower } from "./GroupPower";
import {
  Palette,
  Vote,
  Feather,
  UserPlus,
  Globe,
  Users,
  ScrollText,
} from "lucide-react";
import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";

import { FollowButton } from "./FollowButton";
import { GroupFlag } from "./GroupFlag";
import { useMotionLabels } from "./useMotionLabels";
import { ballotsFirst, pendingBallots, isMember } from "../model/ballot";
import { assemblyRoll, governmentRecord } from "../model/government";
import { Government } from "./Government";
import { EditionLink } from "./EditionLink";
import { GroupStream, type StreamProps } from "./GroupStream";

import type { Edition } from "../hooks/useEdition";
import { MembershipRequest } from "./MembershipRequest";

type GroupEdition = Pick<
  Edition,
  | "current"
  | "flags"
  | "designFlag"
  | "councils"
  | "rememberCouncil"
  | "officeElectionCandidacies"
  | "draft"
  | "reason"
  | "destination"
  | "ownGroups"
  | "council"
  | "write"
  | "writePost"
  | "readingDepth"
  | "rememberDepth"
  | "showProfile"
> & {
  nav: StreamProps["nav"] &
    Pick<
      Edition["nav"],
      | "groupView"
      | "office"
      | "officeVisit"
      | "filedMotion"
      | "show"
      | "mapTarget"
    >;
  community: StreamProps["community"] &
    Pick<
      Edition["community"],
      | "stories"
      | "charters"
      | "usesDemoProfiles"
      | "followGroup"
      | "requestMembership"
    >;
};

export function GroupPage({ edition }: { edition: GroupEdition }) {
  const {
    current: story,
    nav,
    community,
    councils,
    rememberCouncil,
    officeElectionCandidacies,
    readingDepth,
    rememberDepth,
    write,
    writePost,
  } = edition;
  const { groupView: section, office, officeVisit, filedMotion, show } = nav;
  const {
    name: viewer,
    stories,
    me,
    followGroup,
    usesDemoProfiles,
  } = community;
  const charter = community.charters?.[story.groupId];
  const member = isMember(story, viewer);
  const following = me.following.includes(story.groupId);
  const hasDraft = Boolean(edition.draft || edition.reason);
  const localDraft = edition.destination?.id === story.groupId;
  const canPetition =
    member &&
    edition.ownGroups.some(
      ({ id, petition }) => id === story.groupId && petition,
    );
  const onVote = (id: number) => show("ballot", id);
  const { t } = useLingui();
  const { open, decisions, latest, population } = governmentRecord(
    stories,
    story.groupId,
  );
  const tabs = useNavigationHeight<HTMLElement>("--polity-group-tabs-height");
  const start = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const bar = tabs.current;
    const anchor = start.current;
    if (!bar || !anchor) return;
    const update = () => {
      const style = getComputedStyle(bar);
      const compact =
        style.position === "sticky" &&
        anchor.getBoundingClientRect().top <= parseFloat(style.top) + 1;
      bar.toggleAttribute("data-pinned", compact);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [tabs]);
  const narrow = useSingleColumn();
  const phone = usePhoneLayout();
  const inline = narrow && !section;
  const business = [...open, ...decisions];
  const roll = assemblyRoll(business);
  const contextProps = { roll, story, nav, charter, latest, inline, member };
  const context = <GroupContext {...contextProps} />;
  const { electorate } = useMotionLabels();
  const pending = pendingBallots(open, viewer);
  const ballot = pending[0];
  const nextBallot = ballot && (
    <div className="next-ballot">
      <EditionLink
        id={ballot.id}
        page="story"
        nav={nav}
        anchorId="next-ballot-subject"
      >
        <AppText as="small" variant="editionNote">
          {pending.length > 1 && (
            <>
              <Trans>Closes first</Trans> ·{" "}
            </>
          )}
          {electorate(ballot).title} · <BallotDeadline motion={ballot} />
        </AppText>
        <strong>{ballot.title}</strong>
      </EditionLink>
      <AppButton
        id="group-next-ballot"
        className="solid"
        aria-haspopup="dialog"
        aria-describedby="next-ballot-subject"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          onVote(ballot.id);
        }}
      >
        <Vote aria-hidden="true" />
        <Trans>Vote on № {ballot.id}</Trans>
      </AppButton>
    </div>
  );
  const sections = [
    { view: undefined, title: t`For you` },
    { view: "votes", title: t`Votes` },
    { view: "record", title: t`Record` },
    { view: "government", title: t`Government` },
  ] as const;
  return (
    <section className="edition-group" aria-labelledby="group-heading">
      <header className="group-banner">
        <div className="group-intro">
          <div className="flag-holder">
            <GroupFlag
              name={story.group}
              design={edition.flags[story.groupId]}
            />
            {usesDemoProfiles && (
              <AppButton
                className="flag-trigger"
                aria-haspopup="dialog"
                id="design-flag"
                onClick={edition.designFlag}
                title={t`Try a flag design`}
                aria-label={t`Try a flag design for ${story.group}`}
              >
                <Palette className="edit-flag" aria-hidden="true" />
              </AppButton>
            )}
          </div>
          <AppText
            as="h2"
            variant="editionSection"
            id="group-heading"
            data-print="headline"
          >
            {story.group}
          </AppText>
          <div className="group-details">
            <AppText as="small" variant="editionNote" className="group-status">
              <span>
                {member ? (
                  (charter?.standing?.[viewer] ?? t`Member`)
                ) : (
                  <>
                    <Globe aria-hidden="true" />
                    <Trans>Public group</Trans>
                  </>
                )}
              </span>
              {population !== undefined && (
                <span>
                  <Users aria-hidden="true" />
                  <Plural value={population} one="# member" other="# members" />
                </span>
              )}
            </AppText>
            {charter?.institutions?.length ? (
              <OfficeHolders {...contextProps} />
            ) : (
              charter && (
                <AppText variant="editionLead" className="group-purpose" as="p">
                  {charter.purpose}
                </AppText>
              )
            )}
          </div>
        </div>
        {narrow && nextBallot}
        <div className="group-actions">
          {!phone && (
            <AppButton
              id="group-start-post"
              aria-haspopup="dialog"
              className="outline"
              onClick={() => writePost()}
              aria-describedby="group-heading"
            >
              <Feather aria-hidden="true" />
              <Trans>Write a post</Trans>
            </AppButton>
          )}
          {!phone && member && (
            <AppButton
              id="group-propose"
              className={ballot ? "outline" : "solid"}
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true });
                write({ group: story.group });
              }}
              aria-describedby="group-heading"
              aria-haspopup="dialog"
            >
              <ScrollText aria-hidden="true" />
              {!hasDraft
                ? t`Propose a rule`
                : !localDraft
                  ? t`Replace draft with rule…`
                  : edition.council
                    ? t`Switch to citizen vote…`
                    : t`Continue draft`}
            </AppButton>
          )}
          <FollowButton
            variant={following || member ? "outline" : "solid"}
            followed={following}
            onFollow={() => followGroup(story.groupId)}
          />
          {member ? (
            <AppButton
              className="outline"
              onClick={() => show("invite")}
              title={t`Preview invitation`}
              aria-haspopup="dialog"
            >
              <UserPlus aria-hidden="true" />
              <Trans>Invite friends</Trans>
            </AppButton>
          ) : (
            <MembershipRequest edition={edition} />
          )}
        </div>
        {!narrow && nextBallot}
      </header>
      <div id="group-section-start" ref={start} />
      <nav
        ref={tabs}
        className="group-sections"
        id="group-sections"
        aria-label={t`Group sections`}
      >
        {sections.map(({ view, title }) => (
          <EditionLink
            key={view ?? "feed"}
            nav={nav}
            page="group"
            groupView={view}
            id={story.groupId}
            anchorId={`group-${view ?? "feed"}`}
            aria-current={section === view ? "page" : undefined}
          >
            {title}
            {view === "votes" && pending.length > 0 && (
              <span className="votes-due">
                {pending.length}
                <span className="sr-only">
                  {" "}
                  <Trans>due</Trans>
                </span>
              </span>
            )}
          </EditionLink>
        ))}
      </nav>
      {section === "government" ? (
        <Government
          roll={roll}
          key={story.groupId}
          councils={councils}
          rememberCouncil={rememberCouncil}
          groupId={story.groupId}
          group={story.group}
          charter={charter}
          office={office}
          officeVisit={officeVisit}
          member={member}
          pendingMembership={me.requests.includes(story.groupId)}
          stories={business}
          nav={nav}
          officeElectionCandidacies={
            usesDemoProfiles ? officeElectionCandidacies : undefined
          }
          petitionLabel={
            !hasDraft
              ? undefined
              : localDraft && edition.council
                ? t`Continue petition`
                : t`Switch to petition…`
          }
          onPetition={
            canPetition
              ? () => write({ group: story.group, council: true })
              : undefined
          }
          viewer={viewer}
        />
      ) : (
        <div className="group-body" key={section ?? "feed"}>
          <GroupStream
            afterOpen={inline && <GroupPower {...contextProps} />}
            interlude={inline && context}
            section={section}
            groupId={story.groupId}
            open={section === "votes" ? ballotsFirst(open, viewer) : open}
            decisions={decisions}
            community={community}
            onVote={onVote}
            filedMotion={filedMotion}
            nav={nav}
            readingDepth={readingDepth}
            rememberDepth={rememberDepth}
          />
          {!narrow && context}
        </div>
      )}
    </section>
  );
}
