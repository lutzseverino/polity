import { chamberLayout, seatVote, type SeatCounts } from "../../model/chamber";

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
