import { useId } from "react";
import { Seal } from "../../edition/brand";
import { defaultFlag, flagColours, type FlagDesign } from "../../model/flag";

const shapes = {
  standard: "M7 0H143Q150 0 150 7V93Q150 100 143 100H7Q0 100 0 93V7Q0 0 7 0Z",
  round: "M7 0H100A50 50 0 0 1 100 100H7Q0 100 0 93V7Q0 0 7 0Z",
  notch:
    "M7 0H144Q151 0 148 7Q128 50 148 93Q151 100 144 100H7Q0 100 0 93V7Q0 0 7 0Z",
  fork: "M7 0H150L121 50L150 100H7Q0 100 0 93V7Q0 0 7 0Z",
};
const patterns = {
  plain: "",
  stripe: "M9 0H15V100H9ZM19 0H21V100H19Z",
  rails: "M0 5H150V10H0ZM0 90H150V95H0Z",
  corners: "M0 0H36L0 36ZM150 100H114L150 64Z",
};
export function GroupFlag({
  name,
  design = defaultFlag(name),
  sample = false,
}: {
  name: string;
  design?: FlagDesign;
  sample?: boolean;
}) {
  const clip = useId();
  const [field, ink] = flagColours[design.colour];
  // The round fly has no corners. Keep both patches at the hoist.
  const pattern =
    design.shape === "round" && design.pattern === "corners"
      ? "M0 0H36L0 36ZM0 100H36L0 64Z"
      : patterns[design.pattern];
  const width = design.pattern === "rails" ? 72 : 80;
  const middle =
    75 -
    (design.shape === "fork" ? 13 : design.shape === "notch" ? 6 : 0) +
    (design.pattern === "stripe" ? 6 : 0);
  return (
    <svg
      className="group-flag"
      data-print={sample ? undefined : "seal"}
      viewBox="0 0 150 100"
      aria-hidden="true"
      color={ink}
    >
      <defs>
        <clipPath id={clip}>
          <path d={shapes[design.shape]} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <path d="M0 0H150V100H0Z" fill={field} />
        {pattern && (
          <>
            <path d={pattern} fill="currentColor" />
            {/* A narrow hem preserves the silhouette against dark canvas. */}
            <path
              d={shapes[design.shape]}
              stroke={field}
              strokeWidth="5"
              fill="none"
            />
          </>
        )}
        {sample ? (
          <circle cx={middle} cy="50" r="20" fill="currentColor" />
        ) : (
          <svg
            x={middle - width / 2}
            y={50 - width / 2}
            width={width}
            height={width}
          >
            <Seal name={name} mono />
          </svg>
        )}
      </g>
    </svg>
  );
}
