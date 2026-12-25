import {
  leanNib,
  nibOffset,
  smallNib,
  typeBlocks,
} from "../../edition/wordmark";

export function EditionBrand({ printing = false }: { printing?: boolean }) {
  const nib = (
    <g transform={`translate(${nibOffset})`}>
      <path className="nib-display" d={leanNib} />
      <path className="nib-small" d={smallNib} />
    </g>
  );
  return (
    <svg
      className="polity-imprint"
      role="img"
      aria-label="Polity"
      viewBox="-2 -3 630 106"
      fill="currentColor"
      fillRule="evenodd"
    >
      {typeBlocks.map((d, index) => (
        <g key={d} className={`type-block block-${index}`}>
          {printing && <path className="previous" d={d} />}
          <path className="impression" d={d} />
        </g>
      ))}
      <g className="pen-block">
        {printing && <g className="previous">{nib}</g>}
        <g className="impression">{nib}</g>
      </g>
    </svg>
  );
}
