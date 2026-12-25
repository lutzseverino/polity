import { Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight, Feather, RotateCcw } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import type { Side } from "../model/ballot";
import { BallotMark } from "./BallotMark";
import { CitizenBallot } from "./CitizenBallot";

type Props = {
  onWrite: () => void;
  onBrowsePosts: () => void;
  resume: boolean;
};

// A single sample member ballot. Reader opinions never enter this count.
export function HowPolityWorks({ onWrite, onBrowsePosts, resume }: Props) {
  const { t } = useLingui();
  const [member, setMember] = useState<Side>();
  const caption = useRef<HTMLDivElement>(null);
  const step = member ? "result" : "ballot";
  const previous = useRef(step);
  useLayoutEffect(() => {
    if (previous.current !== step) caption.current?.focus();
    previous.current = step;
  }, [step]);
  const yes = 2 + Number(member === "Aye");
  const no = 2 + Number(member === "Nay");
  const stage = member
    ? member === "Aye"
      ? t`The motion passes`
      : t`The motion fails`
    : t`You have the last vote`;
  return (
    <div className="practice">
      <div className="practice-paper">
        <div className="practice-folio">
          <span>
            <Trans>Practice motion</Trans>
          </span>
          <span>
            <Trans>The Friday Club</Trans>
          </span>
        </div>
        <AppText variant="edition" as="p">
          <Trans>Last one to arrive buys the chips.</Trans>
        </AppText>
        <div className="practice-counts">
          <div>
            <Trans>Member vote</Trans>
            <b key={member}>
              {yes} <Trans>aye</Trans> · {no} <Trans>nay</Trans>
            </b>
          </div>
          <CitizenBallot m={{ seats: 5, yes, no }} />
          {member && (
            <span className="practice-verdict" data-passed={member === "Aye"}>
              {member === "Aye" ? t`Passed` : t`Rejected`}
            </span>
          )}
        </div>
      </div>
      <div
        className="practice-caption"
        key={step}
        ref={caption}
        tabIndex={-1}
        role="group"
        aria-labelledby="practice-stage"
        aria-describedby="practice-explanation"
      >
        <AppText id="practice-stage" as="h3" variant="edition">
          {stage}
        </AppText>
        <AppText id="practice-explanation" as="p" variant="edition">
          {member ? (
            <Trans>
              You broke the tie, {yes}–{no}. The result goes on the group’s
              record. Readers can reply and share opinions, but they can’t
              change it.
            </Trans>
          ) : (
            <Trans>
              Imagine you’re one of five friends in the Friday Club. The others
              are split. Do you want this rule?
            </Trans>
          )}
        </AppText>
      </div>
      {!member ? (
        <div
          className="practice-choice"
          role="group"
          aria-label={t`Member vote`}
        >
          {(["Aye", "Nay"] as const).map((side) => (
            <AppButton key={side} onClick={() => setMember(side)}>
              <BallotMark side={side} />
              {side === "Aye" ? t`Vote aye` : t`Vote nay`}
            </AppButton>
          ))}
        </div>
      ) : (
        <div className="practice-next">
          <AppButton className="solid" onClick={onWrite}>
            <Feather />
            {resume ? t`Resume motion` : t`Write a motion`}
          </AppButton>
          <AppButton
            onClick={() => {
              setMember(undefined);
            }}
          >
            <RotateCcw />
            <Trans>Try again</Trans>
          </AppButton>
        </div>
      )}
      <div className="practice-foot">
        <AppText as="p" variant="edition">
          {member ? (
            <Trans>
              Share a poll with friends, or start a group with your first rule.
              Add a title to a post to publish an article.
            </Trans>
          ) : (
            <Trans>
              In a citizen vote, eligible members decide. In a council vote,
              only councillors decide. Reader opinions never change either
              result.
            </Trans>
          )}
        </AppText>
        <AppButton onClick={onBrowsePosts}>
          <Trans>Browse posts</Trans>
          <ArrowRight />
        </AppButton>
      </div>
    </div>
  );
}
