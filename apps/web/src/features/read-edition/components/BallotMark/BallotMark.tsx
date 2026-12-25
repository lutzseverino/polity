import type { Side } from "../../model/ballot";

export function BallotMark({ side }: { side: Side }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {side === "Aye" ? (
        <path pathLength="1" d="M2.4 10.1 7.1 16Q12 8.3 18 3.2" />
      ) : (
        <>
          <path pathLength="1" d="M4.4 3.3 Q9 9 16.3 16.4" />
          <path pathLength="1" d="M16.4 3 Q9 8.7 3.4 16.8" />
        </>
      )}
    </svg>
  );
}
