import { BallotDeadline } from "./RelativeTime";
import { useMotionLabels } from "./useMotionLabels";
import { Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { AppButton as Button } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import { Seal } from "../edition/brand";
import type { Edition } from "../hooks/useEdition";
import { isCastingVote, pendingBallots, type Side } from "../model/ballot";
import { Clipping } from "./Clipping";
import { CopyBlock } from "./PollTools";
import { Tally } from "./VoteGraphic";
import { BallotMark } from "./ReaderPoll";

import "./ballot.css";

type BallotPanelModel = Pick<Edition, "write" | "current"> & {
  nav: Pick<Edition["nav"], "openPage" | "reveal" | "revealVote" | "show">;
  community: Pick<
    Edition["community"],
    | "stories"
    | "name"
    | "vote"
    | "voteStatus"
    | "cancelVote"
    | "usesDemoProfiles"
  >;
};
export function BallotPanel({
  edition,
  instructions,
  view,
}: {
  edition: BallotPanelModel;
  instructions?: ReactNode;
  view: "ballot" | "edition";
}) {
  const { t, i18n } = useLingui();
  const { openPage, reveal, revealVote } = edition.nav;
  const { vote, voteStatus, cancelVote } = edition.community;
  const { write, current } = edition;
  const { group, title, yes, no } = current;
  const [choice, setChoice] = useState<Side>();
  const ballotTitle = useMotionLabels().electorate(current).title;
  useEffect(() => cancelVote, [cancelVote, current.id, view]);
  const recorded = current.status === "Open" && !!current.vote;
  const next = recorded
    ? pendingBallots(
        edition.community.stories.filter(
          (story) => story.groupId === current.groupId,
        ),
        edition.community.name,
      )[0]
    : undefined;
  if (view === "edition" && !reveal && current.status !== "Open") {
    const editionLabel = current.electorate
      ? edition.community.usesDemoProfiles
        ? t`${ballotTitle} · Demo vote.`
        : ballotTitle
      : edition.community.usesDemoProfiles
        ? t`Demo vote.`
        : t`Member vote.`;
    const result = current.status === "Passed" ? t`Passed` : t`Rejected`;
    return (
      <div className="print">
        <Clipping
          motionId={current.id}
          group={group}
          title={title}
          yes={yes}
          no={no}
          ballotTitle={ballotTitle}
          decision={current.status}
          demo={edition.community.usesDemoProfiles}
        />
        <CopyBlock
          label={t`Copy result`}
          text={t`Polity • ${group}\n${title}\n${result} · ${i18n.number(yes)} aye, ${i18n.number(no)} nay. ${editionLabel}`}
        />
      </div>
    );
  }

  return (
    <>
      <div
        className="ballot-reading"
        role="region"
        aria-label={t`Motion № ${current.id}`}
        tabIndex={0}
      >
        {instructions}
        <div className="member-ballot">
          <div className="ballot-folio">
            <Seal name={group} mono />
            <b>{group}</b>
            <AppText as="small" variant="edition">
              <Trans>Motion № {current.id}</Trans>
            </AppText>
          </div>
          <AppText as="h3" variant="edition">
            {title}
          </AppText>
          {current.body && (
            <AppText variant="edition" className="ballot-case">
              {current.body}
            </AppText>
          )}
          <Tally m={current} />
        </div>
        {!recorded && !reveal && isCastingVote(current) && (
          <AppText as="p" variant="edition">
            <Trans>Your vote breaks the tie.</Trans>
          </AppText>
        )}
      </div>
      {recorded ? (
        <div className="ballot-receipt">
          {next && (
            <Button
              className="solid"
              onClick={() => edition.nav.show("ballot", next.id)}
            >
              <Trans>Next ballot · № {next.id}</Trans>
              {(next.closesAt !== undefined || next.closes) && (
                <>
                  {" "}
                  · <BallotDeadline motion={next} />
                </>
              )}{" "}
              <ArrowRight />
            </Button>
          )}
          <Button
            className={next ? "outline" : "solid"}
            onClick={() => openPage("story", current.id)}
          >
            <Trans>View motion</Trans> {!next && <ArrowRight />}
          </Button>
        </div>
      ) : reveal || current.status !== "Open" ? (
        <>
          <Button
            className="solid"
            onClick={() => openPage("decision", current.id)}
          >
            <Trans>Read the result</Trans> <ArrowRight />
          </Button>
          <Button onClick={() => write({ group })}>
            <Trans>Propose another rule</Trans>
          </Button>
        </>
      ) : (
        <>
          <div className="ballot-actions">
            {voteStatus === "pending" && (
              <AppText as="p" variant="edition" role="status">
                <Trans>Recording your vote…</Trans>
              </AppText>
            )}
            {voteStatus === "error" && (
              <AppText as="p" variant="edition" role="alert">
                <Trans>We couldn’t record your vote. Try again.</Trans>
              </AppText>
            )}
            {voteStatus === "rejected" && (
              <AppText as="p" variant="edition" role="alert">
                <Trans>
                  This ballot wasn’t accepted. Check that voting is open and
                  you’re eligible.
                </Trans>
              </AppText>
            )}
            <div className="ballot-choices">
              {(["Aye", "Nay"] as const).map((s) => (
                <Button
                  className={choice === s ? "solid" : "outline"}
                  aria-pressed={choice === s}
                  data-vote={s === "Aye" ? "aye" : "nay"}
                  key={s}
                  disabled={voteStatus === "pending"}
                  onClick={() => setChoice(s)}
                >
                  <BallotMark side={s} />{" "}
                  {s === "Aye" ? t`Vote aye` : t`Vote nay`}
                </Button>
              ))}
            </div>
            <Button
              className="solid cast-vote"
              disabled={!choice || voteStatus === "pending"}
              onClick={async () => {
                if (choice && (await vote(current.id, choice)))
                  revealVote(current.id);
              }}
            >
              {!choice
                ? t`Cast final vote`
                : choice === "Aye"
                  ? t`Cast final vote · Aye`
                  : t`Cast final vote · Nay`}
            </Button>
          </div>
          {voteStatus === "rejected" && (
            <Button onClick={() => openPage("story", current.id)}>
              <Trans>View motion</Trans>
            </Button>
          )}
        </>
      )}
    </>
  );
}
