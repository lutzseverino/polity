import { ConfirmationActions } from "./ConfirmationActions";
import { FiledMotion } from "./MotionSheet";
import { FlagEditor } from "./FlagEditor";
import { CreateSheet } from "./CreateSheet";
import { Trans, useLingui } from "@lingui/react/macro";
import { HowPolityWorks } from "./HowPolityWorks";
import type { ReactNode } from "react";

import { AppButton as Button } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";

import type { Edition } from "../hooks/useEdition";
import type { Dialog } from "../model/navigation";
import { emptyPost } from "../model/posts";
import { AccountPanel } from "./AccountPanel";
import { BallotPanel } from "./BallotPanel";
import { PanelLink } from "./PanelLink";
import { SearchPanel } from "./SearchPanel";

export function EditionDialog({
  edition,
  view,
  accountLink,
  ballotInstructions,
}: {
  edition: Edition;
  view: Dialog;
  accountLink?: ReactNode;
  ballotInstructions?: ReactNode;
}) {
  const { t } = useLingui();
  const { show, openPage, close } = edition.nav;
  const { name, draftPost, editPost } = edition.community;
  const { draft, write, startDraft, replacement, groupName, current } = edition;
  switch (view) {
    case "filing":
      return <FiledMotion story={current} nav={edition.nav} />;
    case "flag":
      return (
        <FlagEditor
          name={current.group}
          design={edition.flags[current.groupId]}
          onApply={edition.applyFlag}
          onCancel={() => close()}
        />
      );
    case "join":
    case "signup":
    case "login":
    case "account":
    case "discard":
      return (
        <AccountPanel view={view} edition={edition} accountLink={accountLink} />
      );
    case "search":
      return <SearchPanel edition={edition} />;
    case "ballot":
    case "edition":
      return (
        <BallotPanel
          instructions={ballotInstructions}
          key={edition.current.id}
          edition={edition}
          view={view}
        />
      );
    case "create":
      return <CreateSheet edition={edition} />;
    case "help":
      return (
        <HowPolityWorks
          resume={!!(edition.draft || edition.reason)}
          onWrite={() => write()}
          onBrowsePosts={() => edition.nav.front("Posts")}
        />
      );
    case "switchPost":
      return (
        <>
          <blockquote>
            {draftPost.title ||
              draftPost.body.slice(0, 125) ||
              edition.community.stories.find(
                (motion) => motion.id === draftPost.linked,
              )?.title}
          </blockquote>
          <ConfirmationActions
            keep={{
              label: t`Continue your post`,
              onClick: () => openPage("writer"),
            }}
            confirm={{
              label:
                edition.nav.page === "group"
                  ? t`Discard and post in ${current.group}`
                  : t`Discard and write about ${current.group}`,
              onClick: () => {
                editPost(
                  edition.nav.page === "group"
                    ? { ...emptyPost, groupId: current.groupId }
                    : { ...emptyPost, linked: current.id },
                );
                edition.choose("post");
                openPage("writer");
              },
            }}
          />
        </>
      );
    case "discardDraft":
      return (
        <ConfirmationActions
          keep={{ label: t`Keep editing`, onClick: () => close() }}
          confirm={{
            label: t`Discard draft`,
            onClick: () => {
              edition.choose(undefined);
              if (edition.nav.editor === "writer") editPost(emptyPost);
              else edition.revise({ type: "reset" });
              edition.nav.closeThen(() => edition.nav.say(t`Draft discarded.`));
            },
          }}
        />
      );
    case "replace":
      if (replacement.changeAudience) {
        return (
          <>
            <blockquote>{draft.trim() || edition.reason.trim()}</blockquote>
            <ConfirmationActions
              keep={{
                label: t`Keep editing my draft`,
                onClick: edition.nav.resumeProposal,
              }}
              confirm={{
                label: replacement.council
                  ? t`Use draft for petition`
                  : t`Use draft for citizen vote`,
                onClick: () => {
                  edition.setGroup(replacement.group, !!replacement.council);
                  show("write");
                },
              }}
            />
          </>
        );
      }
      return (
        <>
          <dl className="draft-comparison">
            <AppText as="dt" variant="edition">
              <Trans>Your draft</Trans>
            </AppText>
            <AppText as="dd" variant="edition">
              {draft.trim() || edition.reason.trim() || (
                <Trans>Untitled proposal</Trans>
              )}
            </AppText>
            <AppText as="dt" variant="edition">
              <Trans>Replace with</Trans>
            </AppText>
            <AppText as="dd" variant="edition">
              {replacement.draft ||
                (replacement.group ? (
                  <Trans>A blank rule for {replacement.group}</Trans>
                ) : (
                  <Trans>A blank rule</Trans>
                ))}
            </AppText>
          </dl>
          <ConfirmationActions
            keep={{
              label: t`Keep editing my draft`,
              onClick: edition.nav.resumeProposal,
            }}
            confirm={{
              label: t`Replace draft`,
              onClick: () => startDraft(replacement),
            }}
          />
        </>
      );
    case "invite":
      if (edition.nav.page === "group")
        return (
          <>
            <div className="note">
              <b>
                <Trans>
                  {name} invited you to {current.group}
                </Trans>
              </b>
              <AppText as="p" variant="edition">
                <Trans>
                  Join to propose rules and vote on new motions. The group
                  publishes its decisions in Polity.
                </Trans>
              </AppText>
            </div>
            <AppText as="p" variant="edition">
              <Trans>
                This is a preview. No invitations are sent and nobody is added
                to the group.
              </Trans>
            </AppText>
            <Button className="outline" onClick={() => close()}>
              <Trans>Back to {current.group}</Trans>
            </Button>
          </>
        );

      return (
        <>
          <div className="note">
            <b>
              <Trans>
                {name} invited you to {groupName}
              </Trans>
            </b>
            <AppText as="p" variant="edition">
              <Trans>Join to vote on “{draft.trim()}”</Trans>
            </AppText>
          </div>
          <AppText as="p" variant="edition">
            <Trans>
              Friends would open a private invitation and choose a pen name. In
              this demo, Sol and Kit take those seats when you create the group.
            </Trans>
          </AppText>
          <PanelLink show={show} to="publish">
            <Trans>Back to my motion</Trans>
          </PanelLink>
        </>
      );
  }
}
