// The masthead, motion documents and PNG press use the same outlines.
// Separate paths let each letter settle independently on refresh.
export const typeBlocks = [
  "M1 0H57C83 0 96 10 96 29C96 51 79 61 54 61H37V85L53 96V100H1V96L13 86V14L1 4ZM37 8V53H50C66 53 71 45 71 30C71 14 65 8 50 8Z",
  "M156 -1C191 -1 208 13 208 42V58C208 87 191 101 156 101C122 101 104 87 104 58V42C104 13 122 -1 156 -1ZM156 7C137 7 130 15 130 39V61C130 85 137 93 156 93C175 93 182 85 182 61V39C182 15 175 7 156 7Z",
  "M217 0H273V4L257 14V91H279Q298 91 307 65H313L311 100H217V96L231 86V14L217 4Z",
  "M386 0H492L493 31H488C480 15 476 9 462 9H452V86L467 96V100H410V96L425 86V9H415C401 9 397 15 389 31H384Z",
  "M497 0H552V4L540 12L567 49L592 12L578 4V0H626V4L610 13L574 59V86L590 96V100H532V96L547 86V60L511 13L497 4Z",
] as const;

export const nibOffset = 348.5;
export const leanNib =
  "M-28 0H28V4L17 14V30L25 53L2.2 100L-3.1 51C3.5 54 8 45 17.5 48L11 39L14.5 29C6 26 0 36 -11 29L-2.2 100L-25 53L-17 30V14L-28 4Z";
// Widen both the flag and its diagonal staff when printed below 35px.
export const smallNib =
  "M-29 0H29V5L19 15V30L27 52L4 100L-1.6 53C5 55 10 46 20 50L12 39L16 28C6 24 0 36 -14 28L-4 100L-27 52L-19 30V15L-29 5Z";

const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-54 -4 108 108"><rect x="-54" y="-4" width="108" height="108" rx="20" fill="#121212"/><path fill="#ffda32" d="${smallNib}"/></svg>`;
export const editionIcon = "data:image/svg+xml," + encodeURIComponent(icon);
