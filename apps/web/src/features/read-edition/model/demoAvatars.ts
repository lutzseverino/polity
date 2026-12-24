// The demo cast is fixed. Keep the same portrait on every appearance,
// and leave pen names outside this edition free for new accounts.
const friends = [
  "Mina",
  "Theo",
  "Inez",
  "Kit",
  "Sal",
  "Lou",
  "Noor",
  "Nico",
  "Ada",
  "Pau",
  "Oli",
  "Rae",
  "sami.mp4",
  "dani_9",
  "tomfromwork",
  "liv.jpg",
  "gabs_96",
  "ryan.exe",
];
const community = [
  "Jo",
  "Ravi",
  "Bea",
  "Wen",
  "Eli",
  "Jay",
  "Ren",
  "Nell",
  "Ari",
  "Imani",
  "Nia",
  "Finn",
  "filmgrain_",
  "vhs.vic",
  "em_35mm",
  "mari.jpg",
  "lou.in.4k",
  "pedal.exe",
  "matt.in.ur.area",
  "zoe.jpeg",
  "crustfund",
  "daniel.mp3",
];

const palettes = [
  ["#f78875", "#ffcb99", "#3c2440", "#425194"],
  ["#9ad6c2", "#98583e", "#221d32", "#ffba44"],
  ["#fdd163", "#bc7354", "#302241", "#b52c48"],
  ["#b8b2f6", "#f7ba91", "#832e34", "#194561"],
  ["#76bce1", "#75402e", "#211924", "#e36d82"],
];

const haircuts = [
  "M12 32Q4 6 29 6Q56 0 52 34L43 21L29 24L31 18L18 26L16 34Z",
  "M13 34C-2 29 6 13 14 14Q13 4 25 6Q34 -2 41 7Q56 6 54 18Q65 26 49 34L46 21Q34 25 21 20Z",
  "M11 45V29Q9 5 31 5Q57 5 54 41L47 33V24H38L34 16L32 24H16V36Z",
  "M12 31Q6 10 24 11Q29 -3 42 8Q53 10 51 24L46 19Q28 9 12 31",
  "M13 34Q7 19 13 11L21 14L23 3L31 11L40 2L41 12L55 7L49 29L45 20L19 24Z",
  "M14 28Q5 16 15 13Q12 2 24 7Q37 3 48 11Q56 14 49 33L44 23Q31 28 20 18Z",
  "M11 32Q4 10 27 9C19 -3 46 -2 38 9Q56 10 51 32Q43 17 35 17L15 30Z",
  "M12 29Q8 5 30 5Q54 3 53 24Q39 23 32 14Q22 26 12 29Z",
];

function portrait(index: number) {
  const [paper, face, hair, shirt] = palettes[index % palettes.length];
  const cut = haircuts[index % haircuts.length];
  const glasses =
    index % 3 === 0
      ? '<path d="M17 28h13v6q-7 7-13 0ZM34 28h13v6q-7 7-13 0ZM30 30h4" fill="none" stroke="#241c31" stroke-width="2"/>'
      : "";
  const smile = index % 2 ? "M27 41q5 5 11 -1" : "M29 42l7 -1";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" fill="${paper}"/>
    <path d="M3 66Q6 49 30 49Q56 47 62 66" fill="${shirt}"/>
    <path d="M24 44v9q8 8 16 0v-9" fill="${face}"/>
    <g transform="rotate(${index % 2 ? -7 : 6} 32 32)">
      <path d="M13 30C4 27 9 40 16 39Q32 61 48 39C57 39 58 26 51 30Q51 11 32 9Q12 10 13 30" fill="${face}"/>
      <path d="${cut}" fill="${hair}"/>
      <path d="M24 30v2m16 -2v2" stroke="#211421" stroke-width="3.5" stroke-linecap="round"/>
      <path d="${smile}" stroke="#3b1927" fill="none" stroke-width="2" stroke-linecap="round"/>
      ${glasses}
    </g>
  </svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

const friendPortraits = new Map(friends.map((name, i) => [name, portrait(i)]));
const allPortraits = new Map([
  ...friendPortraits,
  ...community.map((name, i) => [name, portrait(i + friends.length)] as const),
]);

export function demoAvatars(includeCommunities = false) {
  return includeCommunities ? allPortraits : friendPortraits;
}
