import { Trans, useLingui } from "@lingui/react/macro";
import { paperLimit } from "../../model/chamber";
import type { Motion } from "../../model/motions";
import { BallotDeadline } from "../BallotDeadline";
import { Chamber } from "../Chamber";
import { CitizenBallot } from "../CitizenBallot";
import { useMotionLabels } from "../useMotionLabels";

function usesTurnoutStrip(m: Motion) {
  return m.electorate !== "office_holders" && m.seats > paperLimit;
}

export function Tally({ m }: { m: Motion }) {
  const { status, side, electorate } = useMotionLabels();
  const { i18n } = useLingui();
  const votes = m.yes + m.no;
  const council = m.electorate === "office_holders";
  const strip = usesTurnoutStrip(m);
  const { title, turnout } = electorate(m);
  return (
    <div className="tally" data-status={m.status}>
      {council ? <Chamber m={m} /> : !strip && <CitizenBallot m={m} />}
      <div>
        <div className="member-label">
          <strong>{title}</strong>
          {m.status === "Open" && (m.closesAt !== undefined || m.closes) ? (
            <span>
              <BallotDeadline motion={m} />
            </span>
          ) : (
            <b>{status[m.status]}</b>
          )}
        </div>
        <span className="sr-only">
          <Trans>
            {i18n.number(m.yes)} aye, {i18n.number(m.no)} nay
          </Trans>
        </span>
        <div className="member-count" aria-hidden="true">
          <span data-vote="aye">
            <b>{i18n.number(m.yes)}</b> {side.Aye}
          </span>
          <span data-vote="nay">
            <b>{i18n.number(m.no)}</b> {side.Nay}
          </span>
          {votes < m.seats && m.status === "Open" && (
            <span data-vote="uncast">
              <b>{i18n.number(m.seats - votes)}</b> <Trans>to vote</Trans>
            </span>
          )}
        </div>
        {strip && <CitizenBallot m={m} />}
        <span className={m.electorate || strip ? "member-turnout" : "sr-only"}>
          {turnout}
        </span>
      </div>
    </div>
  );
}
