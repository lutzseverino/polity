import { heraldry } from "./heraldry";

// Ink travels with the ground so the smallest marks on a seal retain contrast.
export const flagColours = {
  gold: ["#ffda45", "#19160f"],
  ivory: ["#fff3d2", "#752028"],
  poppy: ["#be2836", "#fff8e6"],
  pine: ["#13634d", "#fff5d8"],
  blue: ["#2546bc", "#fff7e2"],
  sky: ["#8cd4ed", "#12233b"],
  lilac: ["#c2adef", "#211532"],
  orange: ["#ff854c", "#311807"],
} as const;
export type FlagDesign = {
  shape: "standard" | "round" | "notch" | "fork";
  pattern: "plain" | "stripe" | "rails" | "corners";
  colour: keyof typeof flagColours;
};
export function defaultFlag(name: string): FlagDesign {
  const { seed } = heraldry(name);
  const colour = (["gold", "poppy", "ivory", "pine"] as const)[
    (seed >>> 5) % 4
  ];
  const pattern = (["stripe", "rails", "plain", "corners"] as const)[
    (seed >>> 9) % 4
  ];
  return { colour, pattern, shape: "standard" };
}
