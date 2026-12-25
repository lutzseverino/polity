import { societyInstitutions } from "./demoInstitutions";
import { societyRoles } from "./communityExamples";
import type { GroupCharter } from "./government";

// Sample editorial content, supplied alongside the demo stories. No
// article here grants permissions or determines a ballot's result.
export const demoCharters: Record<string, GroupCharter> = {
  "night-screen": {
    standing: societyRoles,
    proposals: [
      "Ban “you’ll never guess who dies” from the subject line.",
      "Tell us before we book if the dog dies.",
      "Wait until opening night to post the plot twist.",
    ],
    institutions: societyInstitutions,
    purpose:
      "We met in the comments of a one-star review of Ratatouille. Now we run film nights in 38 towns.",
    articles: [
      {
        subject: "Citizens",
        provision:
          "Active members vote on rules for reviews, spoilers and public discussion. Each citizen has one vote per motion.",
      },
      {
        subject: "Screening council",
        provision:
          "Thirteen councillors vote on the programme and ticket fund. The public record shows the totals. The cinema books the films and pays the bills.",
      },
      {
        subject: "Elections",
        provision:
          "Citizens elect the council every six months and the reviewers and independent officers once a year. This demo lets citizens file a council nomination and read the statements. The election itself is outside the demo.",
      },
      {
        subject: "Independent review",
        provision:
          "Reviewers can recommend a new motion at a society meeting. The original decision stays on the record. Independent officers check the accounts and help members raise concerns.",
      },
      {
        subject: "Right of petition",
        provision:
          "Any member can file a petition. Filing opens a council vote. Members can discuss it, and only the councillors on that ballot can vote.",
      },
    ],
  },
  "open-sky": {
    institutions: [
      {
        kind: "service",
        name: "County recorders",
        term: "Branches choose recorders at their spring meetings.",
        powers:
          "Recorders check field notes for the atlas. They have one vote each in the assembly.",
        offices: [
          {
            holder: "Ren",
            role: "Wetlands recorder",
            remit:
              "Compares colony counts with field notes and sends nest locations directly to the survey team.",
            writerId: "ren",
          },
          {
            holder: "Imani",
            role: "Woodland recorder",
            remit:
              "Checks woodland survey reports before the atlas team adds sightings to its map.",
          },
        ],
      },
    ],
    purpose:
      "Birdwatching for people who downloaded the app to identify one annoying noise and now own binoculars.",
    articles: [
      {
        subject: "Field assembly",
        provision:
          "Active members vote on access to the atlas and which sightings the survey team should share.",
      },
      {
        subject: "County recorders",
        provision:
          "Recorders verify sightings in the field. The survey team maintains the atlas. Recorders have no extra vote.",
      },
    ],
  },
  spoke: {
    institutions: [
      {
        kind: "service",
        name: "Duty mechanics",
        term: "Volunteers take one shift at a time.",
        powers:
          "Members vote on lending rules. At the workshop, either mechanic can take a faulty bike out of service.",
        offices: [
          {
            holder: "Nell",
            role: "Opening mechanic",
            remit: "Opens the workshop and assigns repair stands.",
            writerId: "nell",
          },
          {
            holder: "Ari",
            role: "Loan mechanic",
            remit:
              "Inspects returned bikes and hands over the keys for new loans.",
          },
        ],
      },
    ],
    purpose:
      "Fix your bike for the price of a coffee. Bring your own coffee. We spent the budget on a pump.",
    articles: [
      {
        subject: "General meeting",
        provision:
          "Each active member has one vote on workshop hours, fees and loans.",
      },
      {
        subject: "Duty mechanics",
        provision:
          "Two volunteers open the workshop each day. Either may take a faulty bike out of service.",
      },
    ],
  },
  "away-committee": {
    institutions: [
      {
        kind: "service",
        name: "Trip organiser",
        term: "Until everyone returns from Lisbon.",
        powers:
          "Members vote on destinations. The organiser books directly with airlines and hotels.",
        offices: [
          {
            holder: "Inez",
            role: "Trip organiser",
            remit:
              "Holds the deposits, boarding passes and screenshots of everyone saying “100% in”.",
          },
        ],
      },
    ],
    purpose:
      "12 in the chat. 4 in Lisbon. 1 under investigation for posting a stock photo of Frankfurt airport.",
    articles: [
      {
        subject: "Trip assembly",
        provision:
          "Every member gets one vote on destinations, deposits and the duties of the organiser.",
      },
      {
        subject: "Trip organiser",
        provision:
          "One of us holds the booking codes until we get home. The job carries no extra vote.",
      },
    ],
  },
  "flat-6": {
    institutions: [
      {
        kind: "service",
        name: "Housekeeping",
        term: "The chair rotates every Sunday.",
        powers:
          "The chair does the big shop. All five flatmates still get one vote.",
        offices: [
          {
            holder: "Kit",
            role: "Chair this week",
            remit:
              "Keeps the shopping list and tells the landlord the boiler is doing it again.",
          },
        ],
      },
    ],
    proposals: [
      "Anyone who puts on a 12-minute live version loses the aux.",
      "If you say “we should have people over” you clean the bathroom.",
      "Leaving a teaspoon of milk counts as finishing the milk.",
    ],
    purpose:
      "Five flatmates. One sofa. Zero spare rooms, regardless of what Sal has put on Rightmove.",
    articles: [
      {
        subject: "House meeting",
        provision:
          "Each flatmate has one vote. A majority settles questions about rooms, guests and shared bills.",
      },
      {
        subject: "Chair of the week",
        provision:
          "Every Sunday a different flatmate takes over the shopping list and the job of texting the landlord “just following up”.",
      },
    ],
  },
  "sunday-eleven": {
    institutions: [
      {
        kind: "service",
        name: "Team captain",
        term: "The team picks a captain each season.",
        powers:
          "All eleven players vote on club spending. The captain calls substitutions on the pitch.",
        offices: [
          {
            holder: "Nico",
            role: "Captain",
            remit: "Names the starting side and calls substitutions.",
          },
        ],
      },
    ],
    purpose:
      "Sunday football. Currently looking for a keeper, a sponsor and the person who took the bag of balls home in March.",
    articles: [
      {
        subject: "Team meeting",
        provision:
          "Each player has one vote on club funds, kit and honours. The captain has the final say on substitutions.",
      },
    ],
  },
  "late-show": {
    institutions: [
      {
        kind: "service",
        name: "Film night host",
        term: "A different member hosts each week.",
        powers:
          "The host buys snacks. Everyone votes on film rules. Being asleep counts as being asleep, Oli.",
        offices: [
          {
            holder: "Pau",
            role: "Host this week",
            remit: "Sets up the screen and supplies the popcorn.",
          },
        ],
      },
    ],
    purpose:
      "Eight friends spending 90 minutes picking a 90 minute film. Bring snacks. Oli, bring the remote back.",
    articles: [
      {
        subject: "Film night",
        provision:
          "All members vote on the rules for picking films. The host chooses the snacks.",
      },
    ],
  },
  "supper-club": {
    purpose:
      "Six friends, one bill. Tom has been removed as admin pending the outcome of the lime inquiry.",
    articles: [
      {
        subject: "The table",
        provision:
          "One vote each on the standing order. Anyone can ask for more chips. “I’ll just have one of yours” counts as asking for more chips.",
      },
    ],
  },
};
