import { paperLimit, seatVote, type SeatCounts } from "../../model/chamber";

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
