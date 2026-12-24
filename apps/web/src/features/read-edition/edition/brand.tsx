import { heraldry } from "../model/heraldry";
import { leanNib, nibOffset, smallNib, typeBlocks } from "./wordmark";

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

const pairs = [
  ["#115842", "#ccedd9"],
  ["#8b361c", "#fddaae"],
  ["#493295", "#e4dcff"],
  ["#1f448b", "#d1e6fa"],
  ["#8c2443", "#ffd7e0"],
];

export function Seal({ name, mono = false }: { name: string; mono?: boolean }) {
  const { key, seed } = heraldry(name);
  const [ink, paper] = mono
    ? ["currentColor", "none"]
    : pairs[seed % pairs.length];
  const initials = key
    .normalize("NFD")
    .toUpperCase()
    .split(" ")
    .map((word) => word.match(/[\p{L}\p{N}]/u)?.[0])
    .filter((letter): letter is string => Boolean(letter));
  const last = initials.at(-1);
  const number = last && /^[0-9]$/.test(last);
  const initial = number ? last : initials[0];
  const second = !number && initials.length > 1 ? last : undefined;
  const family = (seed >>> 16) % 6;
  const ornament = ornaments[(seed >>> 8) % ornaments.length];
  return (
    <svg
      className="polity-seal"
      viewBox="-50 -50 100 100"
      aria-hidden="true"
      color={ink}
      fill={ink}
    >
      <Frame family={family} paper={paper} variant={(seed >>> 3) % 3} />
      <g transform={family === 1 ? "translate(0 -5)" : "translate(0 0)"}>
        <path d={ornament} transform="translate(-28 0)" />
        <path d={ornament} transform="translate(28 0)" />
        {initial && /[A-Z0-9]/.test(initial) ? (
          second && /^[A-Z]$/.test(second) ? (
            <text
              textAnchor="middle"
              textLength={45}
              lengthAdjust="spacingAndGlyphs"
              fontFamily="Georgia, serif"
              fontSize={34}
              fontWeight="bold"
              y={12}
            >
              {initial}
              {second}
            </text>
          ) : (
            <Monogram letter={initial} />
          )
        ) : (
          <path d={emblems[(seed >>> 6) % emblems.length]} />
        )}
      </g>
    </svg>
  );
}

const ornaments = [
  "M0 -6 3.5 0 0 6 -3.5 0Z",
  "M0 -6Q1 -1 5 0Q1 1 0 6Q-1 1 -5 0Q-1 -1 0 -6Z",
  "M-3.4 0a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0 -6.8 0",
  "M-2.5 -6H2.5V-1H-2.5ZM-2.5 1H2.5V6H-2.5Z",
];

// The bundled blackletter face covers Latin capitals. Other names receive
// a printer’s ornament so a missing font can never turn a seal into a box.
const emblems = [
  "M0 -22Q3 -3 20 0Q3 3 0 22Q-3 3 -20 0Q-3 -3 0 -22Z",
  "M-3 -20A20 20 0 1 0 18 10A16 16 0 0 1 -3 -20M9 -17L11 -11 17 -9 11 -7 9 -1 7 -7 1 -9 7 -11Z",
  "M0 -23 16 1 4 17 2 6A5 5 0 1 0 -2 6L-4 17 -16 1Z",
  "M0 -20 7 -7 21 -9 13 3 19 16H-19L-13 3 -21 -9 -7 -7Z",
];

// UnifrakturCook has unusually deep descenders on some capitals. Align
// the visible ink with the two side ornaments, independent of OS text metrics.
function inkMetrics(letter: string) {
  if (/\d/.test(letter)) return { size: 39, baseline: 14 };
  if (letter === "Q") return { size: 37, baseline: 12 };
  if (letter === "Y") return { size: 41, baseline: 12 };
  if ("AFHJPZ".includes(letter)) return { size: 47, baseline: 15 };
  if ("MOW".includes(letter)) return { size: 48, baseline: 18 };
  return { size: 55, baseline: 20 };
}
function Monogram({ letter }: { letter: string }) {
  const { size, baseline } = inkMetrics(letter);
  return (
    <text
      x={letter === "Q" ? -5 : 0}
      y={baseline}
      textAnchor="middle"
      fontFamily={
        /\d/.test(letter) ? "Georgia, serif" : "UnifrakturCook, Georgia, serif"
      }
      fontSize={size}
      fontWeight="700"
    >
      {letter}
    </text>
  );
}

function Frame({
  family,
  paper,
  variant,
}: {
  family: number;
  paper: string;
  variant: number;
}) {
  const count = 16 + variant * 4;
  switch (family) {
    case 0:
      // Compass rose with four longer cardinal points.
      return (
        <>
          <circle r="35" fill={paper} stroke="currentColor" strokeWidth="3" />
          {Array.from({ length: count }, (_, i) => (
            <path
              key={i}
              d={
                i % (count / 4) === 0
                  ? "M-6 -35 0 -50 6 -35Z"
                  : "M-4 -35 0 -44 4 -35Z"
              }
              transform={`rotate(${(i * 360) / count})`}
            />
          ))}
        </>
      );
    case 1:
      return (
        <>
          <path
            d="M0 -46Q22 -37 43 -37V1Q43 30 0 47Q-43 30 -43 1V-37Q-22 -37 0 -46Z"
            stroke="currentColor"
            fill={paper}
            strokeWidth="4"
          />
          <path
            d="M-36 -30Q-18 -30 0 -38Q18 -30 36 -30M-36 4Q-33 25 0 39Q33 25 36 4Q28 24 0 32Q-28 24 -36 4Z"
            fillRule="evenodd"
          />
          <path d={ornaments[variant]} transform="translate(0 24) scale(.8)" />
        </>
      );
    case 2:
      return (
        <>
          <circle r="34" fill={paper} />
          {[1, -1].map((side) => (
            <g key={side} transform={`scale(${side} 1)`}>
              <path
                d="M-11 45C52 28 47 -10 29 -31"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
              />
              {Array.from({ length: 6 + variant }, (_, i) => (
                <path
                  key={i}
                  transform={`rotate(${-53 + (i * 116) / (6 + variant)})`}
                  d="M39 3Q36 -7 46 -14Q49 -4 39 3Z"
                />
              ))}
            </g>
          ))}
          <path d="M0 -48 3 -41 11 -41 5 -36 7 -28 0 -33 -7 -28 -5 -36 -11 -41 -3 -41Z" />
        </>
      );
    case 3:
      // Admit-one stamp with clipped corners.
      return (
        <>
          <path
            d="M-29 -44H29Q29 -31 42 -31V31Q29 31 29 44H-29Q-29 31 -42 31V-31Q-29 -31 -29 -44Z"
            fill={paper}
            stroke="currentColor"
            strokeWidth="4"
          />
          {[1, -1].map((side) => (
            <g key={side} transform={`scale(1 ${side})`}>
              <path d="M-26 -34H-7V-30H-26ZM7 -34H26V-30H7Z" />
              <path
                d={ornaments[variant]}
                transform="translate(0 -32) scale(.9)"
              />
            </g>
          ))}
        </>
      );
    case 4:
      return (
        <>
          <circle r="36" fill={paper} stroke="currentColor" strokeWidth="3" />
          {Array.from({ length: count }, (_, i) => (
            <circle
              key={i}
              r={62 / count + 2}
              cy="-41"
              transform={`rotate(${(i * 360) / count})`}
            />
          ))}
        </>
      );
    default:
      return (
        <>
          <path
            d="M0 -47 39 -27V27L0 47 -39 27V-27Z"
            fill={paper}
            stroke="currentColor"
            strokeWidth="4"
          />
          <path d="M-25 -26 0 -39 25 -26 0 -32ZM-25 26 0 39 25 26 0 32Z" />
          <path d="M44 -18H48V18H44ZM-44 -18H-48V18H-44Z" />
        </>
      );
  }
}
