import type { Institution } from "../../model/institutions";

// Two inks, a common plinth and the same line weight across the public register.
function AssemblyMark() {
  return (
    <>
      <path d="M22 37h68l11 14H11zM15 54h82v23H15z" fill="currentColor" />
      <path
        d="M21 57v17m5-17v17m60-17v17m5-17v17M29 45h54"
        stroke="var(--paper)"
        strokeWidth="3"
      />
      <path d="M36 58h40v15H36z" fill="var(--paper)" />
      <path d="M43 65.5h26" strokeWidth="2" />
      <path
        d="M42 44 31 16 70 2l12 32-27 10z"
        stroke="var(--paper)"
        strokeWidth="5"
        fill="var(--paper)"
      />
      <path
        d="M42 44 31 16 70 2l12 32-27 10"
        fill="var(--ink)"
        stroke="var(--ink)"
      />
      <path d="m46 24 10 5 8-17" stroke="var(--paper)" strokeWidth="4" />
      <path d="m20 30-10-4m15-4-9-8m68 1 9-9m-5 17 13-6m-11 14 15-2" />
    </>
  );
}
function Chamber() {
  return (
    <>
      <path d="M56 3v15M56 4h15l-4 4 4 4H56" fill="currentColor" />
      <path d="M31 39c0-28 50-28 50 0z" fill="currentColor" />
      <path
        d="M39 39Q39 23 54 18M73 39Q73 23 58 18M50 39Q50 22 55 18M62 39Q62 22 57 18"
        stroke="var(--paper)"
      />
      <path d="m13 43 43-14 43 14z" fill="var(--paper)" strokeWidth="3" />
      <path d="m36 40 20-7 20 7z" fill="var(--ink)" stroke="none" />
      <path d="M16 48h80M16 73h80" strokeWidth="3" />
      {[22, 36, 49, 63, 76, 90].map((x) => (
        <path
          key={x}
          d={`M${x - 4} 52h8l-1.6 3v12l1.6 2h-8l1.6-2V55Z`}
          fill="var(--ink)"
          stroke="none"
        />
      ))}
      <path d="M11 77h90M6 81h100" />
    </>
  );
}
function Scales() {
  return (
    <>
      <path d="M56 9v61M32 75h48M26 80h60" strokeWidth="3" />
      <path d="m56 2 5 8-5 6-5-6zM42 71l14-10 14 10z" fill="currentColor" />
      <path d="M10 24c12 6 22-12 46-3 24-9 34 9 46 3" strokeWidth="4" />
      <circle cx="56" cy="21" r="5" fill="var(--paper)" stroke="var(--ink)" />
      {[23, 89].map((x) => (
        <g key={x} transform={`translate(${x} 23)`}>
          <path
            d="M-17 26 0 0l17 26M0 0v26"
            stroke="var(--ink)"
            strokeWidth="1.6"
          />
          <path d="M-19 26h38c-4 16-34 16-38 0Z" fill="currentColor" />
          <path d="M-12 30h24" stroke="var(--paper)" />
        </g>
      ))}
    </>
  );
}
function Register() {
  return (
    <>
      <path
        d="M54 31C42 23 26 23 8 24v45q28-2 46 6 18-8 46-6V40M54 31v44"
        stroke="var(--ink)"
        strokeWidth="3"
      />
      {[33, 40, 47, 54, 61].map((y) => (
        <path key={y} d={`M16 ${y}q18-1 30 4`} />
      ))}
      <path
        d="M69 51C60 35 73 13 106 3l-5 13-11 6 8-1-8 12-10 3 6 1-15 15z"
        fill="currentColor"
      />
      <path d="M67 52q9-22 33-43" stroke="var(--paper)" strokeWidth="3" />
      <path d="M62 63q12-30 30-44M73 62l18-2M6 75q30-2 48 5 20-7 48-5" />
    </>
  );
}
const marks = {
  assembly: AssemblyMark,
  council: Chamber,
  judiciary: Scales,
  oversight: Register,
  service: Register,
};
export function CivicMark({
  kind,
}: {
  kind: Institution["kind"] | "assembly";
}) {
  const Drawing = marks[kind];
  return (
    <svg
      viewBox="0 0 112 84"
      className="civic-mark"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <Drawing />
    </svg>
  );
}
