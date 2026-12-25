import { imageReply, stickers } from "./stickers";
import { hour, minute, closingIn } from "./time";
import type { Reply } from "./replies";

export type Side = "Aye" | "Nay";
export type Ballot = { name: string; side: Side };

export function tally(ballots: Ballot[]) {
  const yes = ballots.filter(({ side }) => side === "Aye").length;
  return { yes, no: ballots.length - yes };
}

export type Motion = {
  id: number;
  groupId: string;
  group: string;
  author: string;
  title: string;
  body: string;
  createdAt: number;
  status: "Open" | "Passed" | "Rejected";
  closesAt?: number; // Absolute deadline when known. Never parse a translated label.
  closes?: string; // Service label when an absolute deadline is unavailable.
  yes: number; // binding votes
  no: number;
  seats: number; // eligible voters on this motion
  population?: number; // community size, independent of this vote
  // Existing friend-group ballots are direct votes. A procedure must
  // never infer voting rights from membership alone.
  electorate?: "active_members" | "office_holders";
  electors?: string[];
  office?: string;
  // Playable groups have a named roll. Other groups report aggregate counts.
  members?: string[];
  ballots?: Ballot[];
  publicYes: number; // includes visitor's take
  publicNo: number;
  replies: Reply[];
};

const sofaBallots: Ballot[] = [
  { name: "Kit", side: "Aye" },
  { name: "Sal", side: "Nay" },
  { name: "Lou", side: "Aye" },
  { name: "Theo", side: "Nay" },
];
const flatMembers = ["Mina", ...sofaBallots.map(({ name }) => name)];

export function demoMotions(now: number): Motion[] {
  return [
    {
      id: 126,
      groupId: "away-committee",
      group: "Lisbon NO FLAKING",
      author: "Inez",
      createdAt: now - 18 * minute,
      title: "Whoever cancels last has to plan the next trip.",
      body: "12 said yes. 4 showed up. We have 9 bathrooms and the only one here who speaks Portuguese is the fucking Duolingo owl. Last to bail gets the spreadsheet.",
      status: "Open",
      ...closingIn(now, 5),
      seats: 12,
      yes: 7,
      no: 3,
      publicYes: 183,
      publicNo: 46,
      replies: [
        {
          id: 0,
          author: "Theo",
          writerId: "theo",
          createdAt: now - 2 * minute,
          text: "i’ve just had a shower in a different bathroom for the third time today",
        },
        {
          id: -1,
          author: "Inez",
          parentId: -2,
          createdAt: now - 12 * minute,
          text: "noor you sent a photo of a departures board. i reverse image searched it. it’s frankfurt in 2017",
        },
        {
          id: -2,
          author: "Noor",
          writerId: "noor",
          createdAt: now - 14 * minute,
          text: "my flight was cancelled i literally sent proof",
        },
      ],
    },
    {
      id: 125,
      groupId: "flat-6",
      group: "Flat 6",
      author: "Kit",
      createdAt: now - 42 * minute,
      title: "Stop calling the sofa a spare room.",
      body: "Sal listed the living room as a double on the flat swap group. A man just asked me if the guy on the bed comes with it. I’m the guy.",
      status: "Open",
      ...closingIn(now, 9),
      members: flatMembers,
      seats: flatMembers.length,
      ballots: sofaBallots,
      ...tally(sofaBallots),
      publicYes: 91,
      publicNo: 38,
      replies: [
        {
          id: -3,
          author: "Sal",
          writerId: "sal",
          createdAt: now - 11 * minute,
          text: "i said furnished",
        },
        {
          id: -9,
          author: "Theo",
          ...imageReply(stickers.twins),
          writerId: "theo",
          createdAt: now - 19 * minute,
        },
        {
          id: -4,
          author: "Lou",
          createdAt: now - 26 * minute,
          text: "does he want you or can we negotiate",
        },
      ],
    },
    {
      id: 124,
      groupId: "sunday-eleven",
      group: "Expected Regrets FC",
      author: "Nico",
      createdAt: now - hour,
      title: "Retire the number 9 shirt for one season.",
      body: "It ripped clean off Ada on Sunday. We have £3.80 in the club account. The replacement is £6 and the frame we’ve already ordered is £38.",
      status: "Passed",
      closes: "",
      seats: 11,
      yes: 8,
      no: 3,
      publicYes: 46,
      publicNo: 21,
      replies: [
        {
          id: -5,
          author: "Ada",
          writerId: "ada",
          createdAt: now - 40 * minute,
          text: "who put “match worn” on the plaque like i’m fucking ronaldinho",
        },
      ],
    },
    {
      id: 123,
      groupId: "late-show",
      group: "one more then bed",
      author: "Pau",
      createdAt: now - 3 * hour,
      title: "Give each of us one film veto a month.",
      body: "Oli just said “it flies by” about a film with an intermission. I’ve got work at 7.",
      status: "Open",
      ...closingIn(now, 1),
      seats: 8,
      yes: 3,
      no: 2,
      publicYes: 18,
      publicNo: 9,
      replies: [
        {
          id: -17,
          author: "Oli",
          text: "fine i’ll put shrek on",
          createdAt: now - 91 * minute,
        },
        {
          id: -13,
          author: "Pau",
          ...imageReply(stickers.clock),
          createdAt: now - 97 * minute,
        },
        {
          id: -6,
          author: "Oli",
          createdAt: now - 2 * hour,
          text: "it’s 3h 48 and there’s a break",
        },
      ],
    },
    {
      id: 122,
      groupId: "away-committee",
      group: "Lisbon NO FLAKING",
      author: "Noor",
      createdAt: now - 24 * hour,
      title: "A sunrise hike needs unanimous consent.",
      body: "If you want to get me up at 4.30 on holiday there needs to be a fire. And I’d like to see it first.",
      status: "Rejected",
      closes: "",
      seats: 12,
      yes: 5,
      no: 7,
      publicYes: 111,
      publicNo: 5,
      replies: [
        {
          id: -18,
          author: "Inez",
          text: "update. saw a goat. showed it your photos so it knows who didn’t come",
          createdAt: now - 21 * hour,
        },
        {
          id: -14,
          author: "Noor",
          writerId: "noor",
          ...imageReply(stickers.penguin),
          createdAt: now - 23 * hour,
        },
        {
          id: -7,
          author: "Inez",
          createdAt: now - 24 * hour,
          text: "taxi’s here. where is everyone",
        },
      ],
    },
    {
      id: 121,
      groupId: "supper-club",
      group: "Splitwise Survivors",
      author: "Rae",
      createdAt: now - 24 * hour,
      title: "Add a second dessert to the standing order.",
      body: "Order two tiramisus. Last time I got cocoa powder on my sleeve and a payment request for £2.70.",
      status: "Passed",
      closes: "",
      seats: 6,
      yes: 6,
      no: 0,
      publicYes: 123,
      publicNo: 2,
      replies: [
        {
          id: -15,
          author: "Lou",
          text: "i looked down to get a spoon and it was gone",
          createdAt: now - 21 * hour,
        },
        {
          id: -16,
          author: "Rae",
          writerId: "rae",
          ...imageReply(stickers.crowd),
          createdAt: now - 22 * hour,
        },
      ],
    },
  ];
}
