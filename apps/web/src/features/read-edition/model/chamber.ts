import type { Motion } from "./motions";

export type SeatCounts = Pick<Motion, "seats" | "yes" | "no">;

export function seatVote(m: SeatCounts, index: number) {
  return index < m.yes ? "aye" : index >= m.seats - m.no ? "nay" : "uncast";
}

// Small direct votes show ballot papers. For larger electorates show the
// exact proportion of every group in one strip, including pending ballots.
export const paperLimit = 12;

// Allocate seats in proportion to arc length. Ballots and the public
// register share the geometry, never a link between a vote and a person.
export function chamberLayout(total: number) {
  const rows = Math.ceil(Math.sqrt(total / 6));
  const seats = [];
  let placed = 0;
  let radius = Math.min(0.39, rows * 0.16);
  for (let row = 1; row <= rows; row++) {
    const throughRow = Math.round(
      (total * row * (row + 1)) / (rows * (rows + 1)),
    );
    const count = throughRow - placed;
    radius = Math.min(
      radius,
      0.75 * row * Math.sin(Math.PI / (2 * Math.max(count - 1, 1))),
    );
    for (let j = 0; j < count; j++) {
      const angle = count === 1 ? Math.PI / 2 : (Math.PI * j) / (count - 1);
      seats.push({
        angle,
        x: -row * Math.cos(angle),
        y: -row * Math.sin(angle),
      });
    }
    placed = throughRow;
  }
  const edge = rows + radius * 1.15;
  return { edge, radius, seats };
}
