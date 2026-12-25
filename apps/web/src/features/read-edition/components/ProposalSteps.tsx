import { Trans, useLingui } from "@lingui/react/macro";
import { Seal } from "./Seal";
import { ArrowRight, Check, Landmark, Plus, Users } from "lucide-react";

import { AppButton as Button } from "@/components/app/AppButton";
import { NameField } from "./NameField";
import { AppText } from "@/components/app/AppText";

import type { Edition } from "../hooks/useEdition";
import { PanelLink } from "./PanelLink";
import { Clipping } from "./Clipping";
import { CopyBlock } from "./CopyBlock";
import { Count } from "./Count";

type ProposalStepsModel = Pick<
  Edition,
  | "draft"
  | "group"
  | "council"
  | "count"
  | "draftCount"
  | "setGroup"
  | "revise"
  | "newDraft"
  | "poll"
  | "groupName"
  | "groupCount"
  | "ownGroups"
  | "destination"
  | "duplicate"
  | "original"
  | "taken"
  | "publish"
> & {
  nav: Pick<Edition["nav"], "show" | "linkAuth">;
  community: Pick<
    Edition["community"],
    "name" | "publishStatus" | "usesDemoProfiles"
  >;
};
export function ProposalSteps({
  edition,
  view,
}: {
  edition: ProposalStepsModel;
  view: "count" | "receipt" | "publish" | "poll";
}) {
  const { t, i18n } = useLingui();
  const { show, linkAuth } = edition.nav;
  const { name, publishStatus } = edition.community;
  const pending = publishStatus === "pending";
  const {
    draft,
    group,
    council,
    count,
    draftCount,
    setGroup,
    revise,
    newDraft,
    poll,
    groupName,
    groupCount,
    ownGroups,
    taken,
    publish,
  } = edition;
  const existingGroup = edition.destination;
  const openBallot = edition.duplicate ?? edition.original;
  const backToPoll = (
    <PanelLink show={show} to="poll">
      <Trans>Back to my poll</Trans>
    </PanelLink>
  );
  const editDraft = (
    <PanelLink show={show} to="write">
      <Trans>Edit rule</Trans>
    </PanelLink>
  );
  function startVote() {
    if (name) show("publish");
    else linkAuth("signup");
  }
  const startNew = (
    <Button onClick={newDraft}>
      <Trans>Start a new proposal</Trans>
    </Button>
  );
  switch (view) {
    case "count":
      return (
        <>
          <Count
            title={draft}
            values={draftCount}
            onValues={(values) => revise({ type: "replies", values })}
            onDone={(a, b) => {
              revise({ type: "tally", count: [a, b] });
              show("receipt");
            }}
          />
          {backToPoll}
        </>
      );
    case "receipt":
      return (
        count && (
          <>
            <div className="chat-actions">
              <Clipping
                title={draft}
                group={t`Group chat`}
                yes={count[0]}
                no={count[1]}
              />
              <CopyBlock
                label={t`Copy result`}
                text={t`Polity • Chat poll\n${draft}\n${count[0]} aye, ${count[1]} nay. Informal result.`}
              />
            </div>
            <div className="chat-options">
              <div className="formalise">
                <b>
                  <Trans>Make it a group rule?</Trans>
                </b>
                <AppText as="p" variant="edition">
                  {council
                    ? t`Send the petition for a council vote. The chat tally stays separate.`
                    : existingGroup?.citizenVote
                      ? t`File the motion for a citizen vote. The chat tally stays separate.`
                      : t`File the motion for a member vote. The chat tally stays separate.`}
                </AppText>
                <Button className="solid" onClick={startVote}>
                  {council
                    ? t`Start a council vote`
                    : existingGroup?.citizenVote
                      ? t`Start a citizen vote`
                      : t`Start a member vote`}{" "}
                  <ArrowRight />
                </Button>
              </div>
              <div className="receipt-tools">
                <PanelLink show={show} to="count">
                  <Trans>Change tally</Trans>
                </PanelLink>
                {backToPoll}
                {startNew}
              </div>
            </div>
          </>
        )
      );
    case "publish":
      return (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void publish();
          }}
        >
          {ownGroups.length > 0 && (
            <fieldset className="posting-groups" disabled={pending}>
              <legend>
                {existingGroup?.petition ? t`Which group?` : t`Who votes?`}
              </legend>
              {ownGroups.map(({ id, name: ownGroup }) => (
                <Button
                  type="button"
                  key={id}
                  aria-pressed={existingGroup?.id === id}
                  onClick={() => setGroup(ownGroup)}
                >
                  <Seal name={ownGroup} mono />
                  <span>{ownGroup}</span>
                  {existingGroup?.id === id && <Check aria-hidden="true" />}
                </Button>
              ))}
              <Button
                type="button"
                aria-pressed={!existingGroup}
                onClick={() => setGroup()}
              >
                <Plus aria-hidden="true" />
                <span>
                  <Trans>Start a new group</Trans>
                </span>
                {!existingGroup && <Check aria-hidden="true" />}
              </Button>
            </fieldset>
          )}
          {existingGroup?.petition &&
            existingGroup.population !== undefined &&
            !edition.duplicate && (
              <fieldset
                className="posting-groups posting-electorate"
                disabled={pending}
              >
                <legend>
                  <Trans>Who votes?</Trans>
                </legend>
                <Button
                  type="button"
                  aria-pressed={!council}
                  onClick={() => setGroup(existingGroup.name, false)}
                >
                  <Users aria-hidden="true" />
                  <span>
                    <Trans>Citizens</Trans>
                    <AppText as="small" variant="editionNote">
                      <Trans>
                        {i18n.number(existingGroup.population)} citizens
                      </Trans>
                      {" · "}
                      {existingGroup.petition.citizenRemit}
                    </AppText>
                  </span>
                  {!council && <Check aria-hidden="true" />}
                </Button>
                <Button
                  type="button"
                  aria-pressed={council}
                  onClick={() => setGroup(existingGroup.name, true)}
                >
                  <Landmark aria-hidden="true" />
                  <span>
                    {existingGroup.petition.name}
                    <AppText as="small" variant="editionNote">
                      <Trans>
                        {i18n.number(existingGroup.petition.seats)} councillors
                      </Trans>
                      {" · "}
                      {existingGroup.petition.councilRemit}
                    </AppText>
                  </span>
                  {council && <Check aria-hidden="true" />}
                </Button>
              </fieldset>
            )}
          {openBallot && (
            <div className="existing-ballot">
              <AppText as="p" variant="edition" role="status">
                {edition.duplicate ? (
                  <Trans>
                    {openBallot.group} is already voting on this rule in motion
                    № {openBallot.id}.
                  </Trans>
                ) : (
                  <Trans>
                    Your new group will vote separately. The original vote is
                    still open in {openBallot.group}.
                  </Trans>
                )}
              </AppText>
              <Button
                type="button"
                className="outline"
                onClick={() => show("story", openBallot.id)}
              >
                <Trans>Go to the open ballot</Trans> <ArrowRight />
              </Button>
            </div>
          )}
          {!existingGroup && (
            <NameField
              label={t`Group name`}
              placeholder={t`e.g. The Dinner Committee`}
              disabled={pending}
              value={group}
              count={groupCount}
              taken={taken}
              onChange={(value) => revise({ type: "nameGroup", value })}
            />
          )}
          {groupName && !taken && !existingGroup && (
            <PanelLink show={show} to="invite">
              <Trans>Preview friend invitation</Trans>
            </PanelLink>
          )}
          {!edition.duplicate && (
            <>
              {taken ? (
                <AppText as="p" variant="edition" role="alert">
                  <Trans>That group name is taken. Pick another.</Trans>
                </AppText>
              ) : council ? (
                <AppText as="small" variant="editionNote" role="status">
                  {existingGroup?.petition?.holdsSeat
                    ? t`You hold a council seat. You can vote on your own motion.`
                    : t`Any member can petition the council. Only councillors vote. You can join the discussion.`}
                </AppText>
              ) : (
                <AppText as="small" variant="editionNote">
                  {existingGroup
                    ? existingGroup.citizenVote
                      ? t`This motion goes to eligible citizens of ${existingGroup.name}.`
                      : t`Only members of ${existingGroup.name} can vote.`
                    : t`You and two demo members will form a public group.`}
                  {existingGroup?.voters?.length ? (
                    <>
                      {" "}
                      {new Intl.ListFormat(i18n.locale).format(
                        existingGroup.voters,
                      )}
                      .
                    </>
                  ) : null}
                </AppText>
              )}
              <AppText as="small" variant="editionNote">
                <Trans>
                  Voting ends after two days or when everyone votes. The motion
                  passes if there are more ayes than nays.
                </Trans>
                {edition.community.usesDemoProfiles &&
                  !existingGroup?.citizenVote && (
                    <>
                      {" "}
                      <Trans>Demo members vote as soon as you do.</Trans>
                    </>
                  )}
              </AppText>
              {pending && (
                <AppText variant="edition" role="status">
                  <Trans>Filing motion…</Trans>
                </AppText>
              )}
              {publishStatus === "error" && (
                <AppText variant="edition" role="alert">
                  <Trans>
                    Couldn’t file the motion. Your draft is here. Try again.
                  </Trans>
                </AppText>
              )}
              {publishStatus === "rejected" && (
                <AppText variant="edition" role="alert">
                  <Trans>
                    The group couldn’t accept the motion. Check the group name
                    and your membership.
                  </Trans>
                </AppText>
              )}
              <Button
                type="submit"
                disabled={!groupName || taken || pending}
                className="solid"
              >
                {council
                  ? t`Send to council`
                  : existingGroup
                    ? t`File motion`
                    : t`Create group & file motion`}
              </Button>
            </>
          )}
          {editDraft}
        </form>
      );
    case "poll":
      return (
        <>
          <div className="chat-actions">
            <CopyBlock text={poll} label={t`Copy poll`} share />
            <Button
              className="outline"
              onClick={() => show(count ? "receipt" : "count")}
            >
              {count ? t`See chat result` : t`How did they vote?`}
              <ArrowRight />
            </Button>
            <AppText as="small" variant="editionNote">
              <Trans>
                Paste it in your chat, then come back here to count the replies.
                Reloading clears the poll.
              </Trans>
            </AppText>
            {editDraft}
          </div>
          <div className="chat-options">
            <div className="note">
              <b>
                {council
                  ? t`Want a council vote?`
                  : existingGroup?.citizenVote
                    ? t`Want a citizen vote?`
                    : t`Want a member vote?`}
              </b>
              <AppText as="p" variant="edition">
                {council
                  ? t`Send the petition to the council. Only councillors vote.`
                  : existingGroup?.citizenVote
                    ? t`File the motion with the group. Only eligible citizens vote.`
                    : t`File the motion with a group. Only members’ votes count.`}
              </AppText>
              <Button onClick={startVote}>
                {name ? t`Choose a group` : t`Sign up to file a motion`}{" "}
                <ArrowRight />
              </Button>
              {!name && (
                <Button onClick={() => linkAuth("login")}>
                  <Trans>Log in</Trans>
                </Button>
              )}
            </div>
            {startNew}
          </div>
        </>
      );
  }
}
