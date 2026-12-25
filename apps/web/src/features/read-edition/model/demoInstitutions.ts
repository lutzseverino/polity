import type { Institution, PublicOffice } from "./institutions";

const returningOfficer: PublicOffice = {
  holder: "Omar",
  insignia: "elections",
  business: {
    motion: 129,
    duty: "Explained why the 13 councillors voted on local shorts.",
  },
  role: "Returning officer",
  remit: "At club meetings, explains who can stand and how to read the result.",
};

// Like the sample ballots, this edition opens with time left to participate.
const today = new Date();
const year = today.getUTCFullYear();
const spring = today.getTime() < Date.UTC(year, 2, 16) ? year : year + 1;

export const societyInstitutions: readonly Institution[] = [
  {
    kind: "council",
    elected: {
      label: "councillors",
      responsibility: "Vote on screenings and use of the ticket fund",
      cycle: "Elected twice a year",
    },
    name: "Screening council",
    office: "Council",
    election: {
      id: "spring",
      candidaciesOpen: true,
      candidaciesCloseOn: `${spring}-03-15`,
      voteOn: `${spring}-03-22`,
      eligibility:
        "Any citizen can stand and vote. This demo covers nominations only.",
      nextStep: {
        officer: returningOfficer,
        duty: "hosts a Q&A",
      },
      prompt: "What would you bring to the screening programme?",
    },
    petitions: {
      citizenRemit: "Rules for reviews, spoilers and public discussion.",
      councilRemit: "The screening programme and the ticket fund.",
      prompt: "What should the council show next or fund with ticket sales?",
      proposals: [
        "Use the ticket fund to pay for audio descriptions at Sunday screenings.",
        "Show a local documentary before each Friday feature.",
        "Reserve ten free tickets for students at every matinee.",
      ],
    },
    powers: "Councillors vote on films and budgets. The cinema pays the bills.",
    term: "Citizens elect them twice a year.",
    offices: [
      {
        holder: "Bea",
        featured: true,
        insignia: "chair",
        business: {
          motion: 129,
          duty: "Put the local shorts slot on the Friday programme.",
        },
        writerId: "bea",
        role: "Chair",
        remit: "Proposes films for a council vote and hosts Friday screenings.",
      },
      {
        holder: "Finn",
        insignia: "treasury",
        business: {
          motion: 133,
          duty: "Would ask the cinema to put the speaker fee toward captions.",
        },
        role: "Treasurer",
        remit:
          "Checks ticket sales against the council’s budget and sends approved bills to the cinema for payment.",
      },
      {
        holder: "Jo",
        insignia: "scribe",
        business: {
          motion: 129,
          duty: "Proposed a monthly screening for a local short.",
        },
        role: "Secretary",
        remit:
          "Links to council decisions in group posts and answers questions about petitions.",
        writerId: "jo",
      },
      {
        holder: "Asha",
        insignia: "programme",
        business: {
          motion: 108,
          duty: "Prepared a shortlist for the proposed mystery Fridays.",
        },
        role: "Programme lead",
        remit:
          "Collects film suggestions from the discussion and drafts the season’s shortlist.",
      },
      {
        holder: "Eli",
        insignia: "access",
        business: {
          motion: 133,
          duty: "Would ask a captioning studio for a quote.",
        },
        writerId: "eli",
        role: "Access lead",
        remit: "Books captions and audio description for the selected films.",
      },
      {
        holder: "Uma",
        insignia: "guest",
        business: {
          motion: 110,
          duty: "Arranged four dates with the pianist for the silent comedy tour.",
        },
        role: "Guest liaison",
        remit: "Invites directors and negotiates appearance fees.",
      },
      {
        holder: "Leo",
        insignia: "projection",
        business: {
          motion: 106,
          duty: "Tested the travelling screen before its first crossing.",
        },
        role: "Projection lead",
        remit: "Tests the projector and stops the show if the equipment fails.",
      },
      {
        holder: "Wen",
        insignia: "listings",
        business: {
          motion: 132,
          duty: "Asked whether the spoiler rule would cover thumbnails.",
        },
        writerId: "wen",
        role: "Listings editor",
        remit:
          "Writes the cinema’s listings and adds content notes to the printed programme.",
      },
      {
        holder: "Ida",
        insignia: "archive",
        business: {
          motion: 102,
          duty: "Catalogued the reels recovered from the ferry terminal.",
        },
        role: "Archive keeper",
        remit: "Logs print loans and arranges visits to the film archive.",
      },
      {
        holder: "Jay",
        insignia: "branch",
        business: {
          motion: 106,
          duty: "Agreed the route with the island branches.",
        },
        role: "Branch delegate",
        remit: "Coordinates dates for touring prints with local cinemas.",
      },
      {
        holder: "Al",
        insignia: "short",
        business: {
          motion: 129,
          duty: "Collects each branch’s choice for its monthly short.",
        },
        role: "Shorts curator",
        remit:
          "Invites local filmmakers to submit shorts and arranges the director Q&A.",
      },
      {
        holder: "Pia",
        insignia: "venue",
        business: {
          motion: 104,
          duty: "Checked which venues could run a double bill.",
        },
        role: "Venue liaison",
        remit: "Reserves screens and checks each venue’s access arrangements.",
      },
      {
        holder: "Tao",
        insignia: "festival",
        business: {
          motion: 105,
          duty: "Gives reviewers the names of sponsors who covered their festival passes.",
        },
        role: "Festival delegate",
        remit: "Secures festival passes and organises previews for members.",
      },
    ],
  },
  {
    kind: "judiciary",
    elected: {
      label: "reviewers",
      responsibility: "Review concerns about nominations and voting",
      cycle: "Elected yearly",
    },
    check: {
      target: "Screening council",
      label: "Reviewers can recommend a new council motion",
    },
    name: "Review bench",
    term: "Citizens elect three reviewers each year. Councillors cannot stand.",
    powers:
      "Reviewers discuss complaints at a meeting and explain their findings to members.",
    offices: [
      {
        holder: "Mara",
        featured: true,
        insignia: "bench",
        business: {
          motion: 108,
          duty: "Explained why the mystery screening proposal lost by one vote.",
        },
        role: "Presiding reviewer",
        remit:
          "Compares disputed decisions with the charter and explains the findings in a post.",
      },
      {
        holder: "Niko",
        insignia: "review",
        business: {
          motion: 132,
          duty: "Explains why citizens vote on the spoiler rule.",
        },
        role: "Election reviewer",
        remit:
          "Answers questions about nominations and compares reported totals with the public result.",
      },
      {
        holder: "Lin",
        insignia: "notice",
        business: {
          motion: 104,
          duty: "Explained why only councillors could vote on the double bill.",
        },
        role: "Membership reviewer",
        remit:
          "Helps members check which motions they can vote on and raise concerns at meetings.",
      },
    ],
  },
  {
    kind: "oversight",
    elected: {
      label: "officers",
      responsibility: "Check cinema accounts and explain elections",
      cycle: "Elected yearly",
    },
    check: {
      target: "Review bench",
      label: "Zoe can ask the review bench for advice",
    },
    name: "Independent officers",
    term: "Citizens elect the officers at the winter meeting each year.",
    powers:
      "Officers report to members at society meetings. These roles carry no council vote.",
    offices: [
      {
        holder: "Ada",
        featured: true,
        insignia: "audit",
        business: {
          motion: 133,
          duty: "Compares the proposed captioning budget with the cinema’s ticket receipts.",
        },
        role: "Auditor",
        remit:
          "Compares the cinema’s receipts with spending decisions in the public record.",
      },
      returningOfficer,
      {
        holder: "Zoe",
        insignia: "ombud",
        business: {
          motion: 109,
          duty: "Helps readers flag missing translator credits in replies to reviews.",
        },
        role: "Ombud",
        remit:
          "Listens to complaints at society meetings and helps members raise them with reviewers.",
      },
    ],
  },
];
