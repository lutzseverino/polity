import { BallotDeadline } from "../RelativeTime";
import { Trans, useLingui } from "@lingui/react/macro";
import { useMotionLabels } from "../useMotionLabels";
import { chamberLayout } from "../../model/chamber";
import type { Motion } from "../../model/motions";

type SeatCounts = Pick<Motion, "seats" | "yes" | "no">;

function seatVote(m: SeatCounts, index: number) {
  return index < m.yes ? "aye" : index >= m.seats - m.no ? "nay" : "uncast";
}

// A single curved bench stays legible when just three councillors vote.
// Position is aggregate only. Never associate a seat with a member.
function Bench({ m }: { m: SeatCounts }) {
  const width = Math.min(20, 107 / m.seats);
  return (
    <svg className="chamber" aria-hidden="true" viewBox="-48 -48 96 54">
      <path
        d="M-39 0a39 39 0 0 1 78 0"
        fill="none"
        stroke="currentColor"
        opacity=".32"
        strokeWidth="1.5"
      />
      {Array.from({ length: m.seats }, (_, i) => {
        const angle = m.seats === 1 ? 0 : (i / (m.seats - 1) - 0.5) * 156;
        return (
          <g key={i} transform={`rotate(${angle})`}>
            <rect
              data-print="seat"
              data-vote={seatVote(m, i)}
              x={-width / 2}
              y="-46"
              width={width}
              height="15"
              rx="3"
            />
          </g>
        );
      })}
      <path
        d="M-11 0h22m-18 -4h14"
        stroke="currentColor"
        strokeWidth="2"
        opacity=".78"
      />
    </svg>
  );
}

// Every bench spans the electorate. Continuous arcs keep even fractions
// of one percent proportional, with fixed rendering and animation costs.
function Parliament({ m }: { m: SeatCounts }) {
  const segments = [
    { vote: "aye", start: 0, count: m.yes },
    { vote: "uncast", start: m.yes, count: m.seats - m.yes - m.no },
    { vote: "nay", start: m.seats - m.no, count: m.no },
  ].filter(({ count }) => count > 0);
  return (
    <svg
      className="chamber parliament"
      aria-hidden="true"
      viewBox="-46 -46 92 48"
      fill="none"
    >
      {[18, 26, 34, 42].map((r) => (
        <g key={r} data-print="seat" strokeWidth="5.6">
          {segments.map(({ vote, start, count }) => (
            <path
              key={vote}
              data-vote={vote}
              d={`M${-r} 0a${r} ${r} 0 0 1 ${2 * r} 0`}
              pathLength="1"
              strokeDasharray={`${count / m.seats} 1`}
              strokeDashoffset={-start / m.seats}
            />
          ))}
        </g>
      ))}
      <path d="M-10 0h20m-16 -4h12" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

const individualSeatLimit = 60;

// Each row gets seats in proportion to its arc length. Sorting by angle
// groups votes across the rows, with uncast seats between the two sides.
export function Chamber({ m }: { m: SeatCounts }) {
  if (m.seats > 0 && m.seats <= 7) return <Bench m={m} />;
  if (m.seats > individualSeatLimit) return <Parliament m={m} />;
  if (!m.seats) return null;
  const { edge, radius, seats } = chamberLayout(m.seats);
  return (
    <svg
      className="chamber"
      aria-hidden="true"
      viewBox={`${-edge} ${-edge} ${edge * 2} ${edge + radius * 1.15}`}
    >
      {seats
        .sort((a, b) => a.angle - b.angle)
        .map(({ x, y }, i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={radius}
            data-print="seat"
            data-vote={seatVote(m, i)}
          />
        ))}
    </svg>
  );
}

// Small direct votes show ballot papers. For larger electorates show the
// exact proportion of every group in one strip, including pending ballots.
const paperLimit = 12;
function usesTurnoutStrip(m: Motion) {
  return m.electorate !== "office_holders" && m.seats > paperLimit;
}
export function CitizenBallot({ m }: { m: SeatCounts }) {
  if (!m.seats) return null;
  if (m.seats > paperLimit) {
    return (
      <div className="ballot-strip" aria-hidden="true">
        <span data-print="seat" data-vote="aye" style={{ flexGrow: m.yes }} />
        <span data-print="seat" data-vote="nay" style={{ flexGrow: m.no }} />
        <span
          data-print="seat"
          data-vote="uncast"
          style={{ flexGrow: Math.max(0, m.seats - m.yes - m.no) }}
        />
      </div>
    );
  }
  const columns = m.seats > 6 ? Math.ceil(m.seats / 2) : m.seats;
  const rows = Math.ceil(m.seats / columns);
  return (
    <svg
      className="citizen-ballot"
      viewBox={`0 0 ${columns * 16} ${rows * 21}`}
      aria-hidden="true"
    >
      {Array.from({ length: m.seats }, (_, i) => {
        const vote = seatVote(m, i);
        return (
          <g
            key={i}
            data-print="seat"
            transform={`translate(${(i % columns) * 16 + 1} ${Math.floor(i / columns) * 21 + 1})`}
          >
            <path
              data-vote={vote}
              d="M1 1H9L13 5V18H1Z"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            {vote !== "uncast" && (
              <path
                d={
                  vote === "aye"
                    ? "M3.3 10.1 6 13 10.8 7.3"
                    : "M4 7 10 13 M10 7 4 13"
                }
                fill="none"
                stroke="var(--wash)"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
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
