import type { Story } from "./ballot";
import type { GroupCharter } from "./government";
import type { PersonalPost } from "./posts";
import type { Reply } from "./replies";
import { imageReply, stickers, type Sticker } from "./stickers";
import { closingIn, hour, minute } from "./time";

const day = 24 * hour;

type Community = {
  groupId: string;
  group: string;
  population: number;
  charter: GroupCharter;
  motions: Omit<
    Story,
    "groupId" | "group" | "population" | "seats" | "electorate"
  >[];
  posts: Omit<PersonalPost, "groupId">[];
};

export function interestGroups(now: number) {
  function reply(
    id: number,
    author: string,
    ago: number,
    content: string | Sticker,
    parentId?: number,
  ): Reply {
    return {
      id,
      author,
      createdAt: now - ago,
      parentId,
      ...(typeof content === "string"
        ? { text: content }
        : imageReply(content)),
    };
  }

  const groups: Community[] = [
    {
      groupId: "being-weird",
      group: "Am I Being Weird?",
      population: 6_841_273,
      charter: {
        purpose:
          "Tell us exactly what you did. Strangers will let you know if you can go back to that gym.",
        articles: [
          {
            subject: "Right of reply",
            provision:
              "If the other person finds the thread, let them tell their side in the replies before you all start playing detective.",
          },
        ],
      },
      motions: [
        {
          id: 134,
          author: "zoe.jpeg",
          createdAt: now - 14 * minute,
          title: "Make people put their ages in the first paragraph.",
          body: "I just spent 25 minutes typing out how to set boundaries with his mum. He’s 46. She’s 71. It’s her fucking car.",
          status: "Open",
          ...closingIn(now, 23),
          yes: 18204,
          no: 1291,
          publicYes: 31770,
          publicNo: 408,
          replies: [
            reply(
              -2001,
              "mari.jpg",
              minute,
              "she’s picked him up. check his edit",
              -2003,
            ),
            reply(-2002, "ryan.exe", 3 * minute, stickers.driver),
            reply(
              -2003,
              "Jay",
              6 * minute,
              "has anyone gone to get him or is he still at bowling",
            ),
            reply(
              -2004,
              "Lou",
              9 * minute,
              "i like finding out naturally. like a twist",
            ),
          ],
        },
        {
          id: 146,
          author: "Jay",
          createdAt: now - 9 * day,
          title: "Keep wedding disputes in one weekly thread.",
          body: "Five bridesmaids have quit the same wedding. I’m just trying to find them all in order.",
          status: "Rejected",
          closes: "",
          yes: 643177,
          no: 2308481,
          publicYes: 7816,
          publicNo: 53153,
          replies: [
            reply(
              -2005,
              "Noor",
              8 * day,
              "do you have a link to the one from the horse’s owner",
            ),
          ],
        },
      ],
      posts: [
        {
          id: 21,
          author: "mari.jpg",
          writerId: "mari",
          title: "",
          createdAt: now - 5 * minute,
          likes: 1843,
          body: "my hinge date brought a mate in case it got awkward. it did so i talked to the mate. is it evil if i go to his birthday",
          replies: [
            reply(-2011, "mari.jpg", minute, "which one", -2012),
            reply(-2012, "sami.mp4", 2 * minute, "do you even like him"),
            reply(-2013, "Bea", 3 * minute, stickers.lawyer),
            reply(
              -2014,
              "crustfund",
              4 * minute,
              "he brought his own competition to a home game",
            ),
          ],
        },
        {
          id: 22,
          author: "daniel.mp3",
          writerId: "daniel",
          title: "Update on the printer I share with my ex",
          createdAt: now - 3 * day,
          likes: 92731,
          body: "I moved out in June. Every couple of weeks my printer would wake me up at 2am and print a single boarding pass for a flight from Bristol to Belfast.\n\nYou were right. He was still signed in. You were wrong about him trying to make me jealous. His dad bought a printer that looks exactly like mine and they’ve been taking it back to Currys every other Saturday.\n\nI’ve posted them the boarding passes. His dad’s sent me £12 for ink.",
          replies: [
            reply(
              -2015,
              "Nico",
              2 * day,
              "there were people in part one telling you to move again",
            ),
            reply(
              -2016,
              "Inez",
              2.5 * day,
              "please tell me you printed the postage label at theirs",
            ),
          ],
        },
      ],
    },
    {
      groupId: "orange-cats",
      group: "One Orange Brain Cell",
      population: 2_107_846,
      charter: {
        purpose:
          "Orange cats taking turns with the family brain cell. Please put his name in the post.",
        articles: [
          {
            subject: "Cat tax",
            provision:
              "Use your own photos and videos. Foster homes can include a local adoption link.",
          },
        ],
      },
      motions: [
        {
          id: 135,
          author: "Kit",
          createdAt: now - 55 * minute,
          title: "Let torties compete in the ginger of the month poll.",
          body: "Frankie is at least 30% orange and got stuck in a fitted sheet she wasn’t in when I put it on the bed.",
          status: "Open",
          ...closingIn(now, 47),
          yes: 76243,
          no: 73889,
          publicYes: 133705,
          publicNo: 8174,
          replies: [
            reply(-2021, "Rae", 7 * minute, "qualify on performance"),
            reply(-2022, "Ren", 12 * minute, stickers.crowd),
            reply(-2023, "Sal", 36 * minute, "is the sheet still moving"),
          ],
        },
        {
          id: 147,
          author: "Lou",
          createdAt: now - 15 * day,
          title:
            "Start posts with “Double life” if your cat lives at two houses.",
          body: "Trying to get the two families feeding Alan to recognise each other’s posts.",
          status: "Passed",
          closes: "",
          yes: 611532,
          no: 12687,
          publicYes: 89231,
          publicNo: 425,
          replies: [reply(-2024, "tomfromwork", 12 * day, "you mean Dennis?")],
        },
      ],
      posts: [
        {
          id: 23,
          author: "liv.jpg",
          writerId: "liv",
          title: "",
          createdAt: now - 23 * minute,
          likes: 8395,
          body: "took the bell off ham’s collar cos i read it stresses them out. he’s picked it up in his mouth and is shaking it at me",
          replies: [
            reply(-2025, "Jay", 3 * minute, "reception is unattended"),
            reply(-2026, "Ada", 9 * minute, stickers.clock),
            reply(-2027, "Ari", 15 * minute, "ham 😭"),
          ],
        },
        {
          id: 24,
          author: "tomfromwork",
          writerId: "tom",
          title: "",
          linked: 147,
          createdAt: now - 10 * day,
          likes: 152408,
          body: "update on alan/dennis. his actual name is Keith. the vet rang a third woman",
          sticker: stickers.twins,
          replies: [
            reply(
              -2029,
              "Lou",
              8 * day,
              "yeah it’s called shared custody",
              -2028,
            ),
            reply(-2028, "Bea", 9 * day, "do you have a group chat"),
          ],
        },
      ],
    },
    {
      groupId: "renters-uk",
      group: "Renters UK",
      population: 864_203,
      charter: {
        purpose:
          "Flat hunting, deposit disputes and the worst room you can get for £900 a month.",
        articles: [
          {
            subject: "Listings",
            provision:
              "Give the monthly price and nearest station. Keep house numbers, names and phone numbers private.",
          },
        ],
      },
      motions: [
        {
          id: 136,
          author: "Noor",
          createdAt: now - 3 * hour,
          title: "Put the rent in the title, even when it’s embarrassing.",
          body: "We’re 80 comments deep on whether the bed can legally go there and OP’s just revealed it’s £1,400 plus bills. In Hull.",
          status: "Open",
          ...closingIn(now, 21),
          yes: 89214,
          no: 8704,
          publicYes: 47319,
          publicNo: 552,
          replies: [
            reply(
              -2031,
              "Nell",
              53 * minute,
              "per room too please. got excited about a six bed for £650 and rang my entire family",
            ),
            reply(-2032, "Eli", 2 * hour, "IN HULL??"),
          ],
        },
      ],
      posts: [
        {
          id: 25,
          author: "gabs_96",
          writerId: "gabs",
          title: "",
          createdAt: now - 77 * minute,
          likes: 4791,
          body: "landlord’s asked me to be in for a viewing and say i love living here. i said i do. he’s put the rent up again so i can’t. he’s replied “maybe leave that last bit”",
          replies: [
            reply(
              -2033,
              "Ravi",
              8 * minute,
              "mate the viewing is your exit interview",
            ),
            reply(-2034, "Pau", 24 * minute, stickers.witness),
          ],
        },
        {
          id: 26,
          author: "Ari",
          writerId: "ari",
          title: "I went to see the flat with the communal bath",
          createdAt: now - 17 * hour,
          likes: 29804,
          body: "Quick update for everyone who thought the agent meant a shared bathroom. I asked on the phone and she said it would make more sense in person.\n\nThere’s a roll-top bath in the kitchen. The current tenant has a sheet on a rail for privacy. I gave the rail a little tug and all the mugs started moving.\n\n£875, Salford. Someone’s taken it.",
          replies: [
            reply(
              -2036,
              "Ari",
              7 * hour,
              "i’m so sorry i thought you were joking. dm me",
              -2035,
            ),
            reply(
              -2035,
              "matt.in.ur.area",
              8 * hour,
              "i’ve taken it. can you delete this please",
            ),
          ],
        },
      ],
    },
    {
      groupId: "whats-this",
      group: "What Is This Thing?",
      population: 4_528_093,
      charter: {
        purpose:
          "Object identification by people who’ve spent 19 years waiting for someone to ask about that hinge.",
        articles: [
          {
            subject: "Solved threads",
            provision:
              "Edit your post to start with SOLVED when you confirm the answer. Leave it up so the next person can find it.",
          },
        ],
      },
      motions: [
        {
          id: 137,
          author: "Wen",
          createdAt: now - 38 * minute,
          title: "Allow a second photo after a thread is marked solved.",
          body: "Sometimes the solution is “turn it over” and I’d quite like to see the other side.",
          status: "Open",
          ...closingIn(now, 23),
          yes: 38451,
          no: 1897,
          publicYes: 11259,
          publicNo: 99,
          replies: [
            reply(
              -2041,
              "Oli",
              12 * minute,
              "i still think about that little door in the floor of the pub",
            ),
          ],
        },
        {
          id: 148,
          author: "Imani",
          createdAt: now - 23 * day,
          title: "Require a ruler in every photo.",
          body: "Last night we identified a piece of a wind turbine as an earring back.",
          status: "Rejected",
          closes: "",
          yes: 330184,
          no: 1518780,
          publicYes: 19548,
          publicNo: 21785,
          replies: [
            reply(
              -2042,
              "filmgrain_",
              22 * day,
              "i don’t own a ruler but can do a banana and specify the shop",
            ),
          ],
        },
      ],
      posts: [
        {
          id: 27,
          author: "Oli",
          writerId: "oli",
          title: "",
          createdAt: now - 44 * minute,
          likes: 24103,
          body: "SOLVED. small metal disc found under my desk. apparently the bit on the bottom of my chair that stops it doing th",
          replies: [
            reply(-2043, "dani_9", 4 * minute, stickers.penguin),
            reply(
              -2044,
              "Jo",
              18 * minute,
              "the fact that he came back to mark it solved",
            ),
            reply(-2045, "Nia", 28 * minute, "oli?"),
          ],
        },
      ],
    },
    {
      groupId: "manchester-gigs",
      group: "Manchester Gigs",
      population: 32_481,
      charter: {
        purpose:
          "Small venues, spare tickets and set times. Yes, the last tram is a valid reason to ask.",
        articles: [
          {
            subject: "Ticket exchange",
            provision:
              "Face value or less. Include booking fees in the price and edit your post to say SOLD when they go.",
          },
        ],
      },
      motions: [
        {
          id: 138,
          author: "vhs.vic",
          createdAt: now - 5 * hour,
          title: "Pin tonight’s stage times above the ticket swap.",
          body: "Doors 7. Opener 8. Headliner 9. Bus replacement service from 9.06. Let’s get it all on one screen.",
          status: "Open",
          ...closingIn(now, 7),
          yes: 2174,
          no: 513,
          publicYes: 804,
          publicNo: 71,
          replies: [
            reply(
              -2051,
              "daniel.mp3",
              51 * minute,
              "can do Gorilla and the Ritz most nights, i work between the two",
            ),
          ],
        },
        {
          id: 149,
          author: "Jay",
          createdAt: now - 6 * day,
          title: "Put two tickets aside for the support act’s parents.",
          body: "At our own nights we can afford two guest list spots. Let the opener pick who gets them.",
          status: "Passed",
          closes: "",
          yes: 15071,
          no: 3408,
          publicYes: 1844,
          publicNo: 74,
          replies: [
            reply(
              -2052,
              "liv.jpg",
              4 * day,
              "my dad just asked if he can bring his mate instead of my mum",
            ),
          ],
        },
      ],
      posts: [
        {
          id: 28,
          author: "daniel.mp3",
          writerId: "daniel",
          title: "",
          createdAt: now - 33 * minute,
          likes: 291,
          body: "to the girl at YES last night who asked me to hold her drink while she went to the toilet. i was doing merch. i sold it",
          replies: [
            reply(-2053, "Inez", 10 * minute, "have you got it in a medium"),
            reply(-2054, "mari.jpg", 22 * minute, stickers.laugh),
          ],
        },
        {
          id: 29,
          author: "vhs.vic",
          writerId: "vic",
          title: "",
          createdAt: now - 6 * hour,
          likes: 33,
          body: "2 x Deaf Institute tonight, free if you can collect by 6. my sister’s had the baby!!",
          replies: [
            reply(
              -2055,
              "vhs.vic",
              4 * hour,
              "gone to nell, cheers for all the nice messages x",
            ),
            reply(
              -2056,
              "Nell",
              5 * hour,
              "can be there at half five! congrats auntie 🥹",
            ),
          ],
        },
      ],
    },
    {
      groupId: "meal-prep",
      group: "Meal Prep Sunday",
      population: 1_365_024,
      charter: {
        purpose:
          "Recipes, freezer swaps and honest reviews of what the chicken’s like by Thursday.",
        articles: [
          {
            subject: "Recipes",
            provision:
              "Share the ingredients, portions and method in the thread. A link to your cookbook is fine after that.",
          },
        ],
      },
      motions: [
        {
          id: 139,
          author: "crustfund",
          createdAt: now - 16 * hour,
          title: "Count the groceries you already had when posting a budget.",
          body: "£8 for a week of lunches. Step one, take a whole salmon out of your freezer.",
          status: "Open",
          ...closingIn(now, 8),
          yes: 121994,
          no: 88021,
          publicYes: 10518,
          publicNo: 6349,
          replies: [
            reply(
              -2061,
              "ryan.exe",
              2 * hour,
              "fair but i’m not working out the depreciation on a bay leaf",
            ),
            reply(
              -2062,
              "Wen",
              7 * hour,
              "cost per serving is all i want honestly",
            ),
          ],
        },
      ],
      posts: [
        {
          id: 30,
          author: "crustfund",
          writerId: "crust",
          title: "",
          createdAt: now - 4 * hour,
          likes: 39486,
          body: "first time prepping for 5 days. thought i’d be sick of the chilli by wednesday but i’ve eaten it all tonight",
          sticker: stickers.exhausted,
          replies: [
            reply(
              -2063,
              "Noor",
              14 * minute,
              "you’ve freed up the rest of the week for other meals",
            ),
            reply(
              -2064,
              "Rae",
              3 * hour,
              "can we get the recipe that’s a hell of a review",
            ),
          ],
        },
        {
          id: 31,
          author: "Rae",
          writerId: "rae",
          title: "Six dinners out of one roast chicken",
          createdAt: now - 5 * day,
          likes: 2722,
          body: "I posted about cooking for one after a breakup. Someone suggested a freezer swap. Three of us did it on Sunday. We each cooked six portions and took home two of everything.\n\nLemon chicken and potatoes, a red lentil dal, and two pies with little pastry leaves on them. I don’t know why the leaves made me cry but they did.\n\nDoing it again this week. I’ve bought a tiny star cutter.",
          replies: [
            reply(
              -2065,
              "gabs_96",
              4 * day,
              "oh i remember your post. so glad you’re eating again ❤️",
            ),
          ],
        },
      ],
    },
    {
      groupId: "budget-pc",
      group: "Budget PC Builds",
      population: 715_608,
      charter: {
        purpose:
          "Secondhand parts, troubleshooting and the cheapest possible way to run one heavily modded game.",
        articles: [
          {
            subject: "Build help",
            provision:
              "Include your country, budget and what you want to play. Mark affiliate links and your own listings.",
          },
        ],
      },
      motions: [
        {
          id: 140,
          author: "ryan.exe",
          createdAt: now - 10 * hour,
          title: "Hold people to the budget in the original post.",
          body: "He asked for a £300 build for his little brother. Top comment is a finance plan.",
          status: "Open",
          ...closingIn(now, 14),
          yes: 50173,
          no: 4148,
          publicYes: 9031,
          publicNo: 242,
          replies: [
            reply(
              -2071,
              "Theo",
              36 * minute,
              "for just £70 more you could get a slightly older brother",
            ),
            reply(-2072, "Sal", 5 * hour, "does that include peripherals"),
          ],
        },
        {
          id: 150,
          author: "sami.mp4",
          createdAt: now - 19 * day,
          title: "Add a solved tag for loose cables.",
          body: "We have eight tags for graphics cards and none for what fixed half the threads this week.",
          status: "Passed",
          closes: "",
          yes: 102836,
          no: 37521,
          publicYes: 8945,
          publicNo: 785,
          replies: [],
        },
      ],
      posts: [
        {
          id: 32,
          author: "sami.mp4",
          writerId: "sami",
          title: "",
          createdAt: now - 18 * minute,
          likes: 2713,
          body: "fixed it. hdmi was in the motherboard. to the guy who circled the right hole in red and said “here princess” thank you and fuck you",
          replies: [
            reply(-2073, "Eli", 3 * minute, stickers.applause),
            reply(-2074, "ryan.exe", 8 * minute, "any time x"),
          ],
        },
      ],
    },
    {
      groupId: "easy-pace",
      group: "Easy Pace Run Club",
      population: 12_937,
      charter: {
        purpose:
          "London social runs for people who like a bit of walking. Meet by the big duck in Victoria Park.",
        articles: [
          {
            subject: "Pace groups",
            provision:
              "Each pace has a lead and a volunteer at the back. Nobody finishes alone unless they specifically ask to.",
          },
        ],
      },
      motions: [
        {
          id: 141,
          author: "pedal.exe",
          createdAt: now - 85 * minute,
          title: "The slowest runner sets the pace on a social 5k.",
          body: "Yesterday the guy at the front turned round to check we were still there and ran backwards faster than I can run forwards.",
          status: "Open",
          ...closingIn(now, 22),
          yes: 1492,
          no: 641,
          publicYes: 557,
          publicNo: 96,
          replies: [
            reply(
              -2081,
              "Nico",
              38 * minute,
              "saw him doing little loops round you lot on strava",
            ),
            reply(-2082, "Oli", hour, stickers.exhausted),
          ],
        },
      ],
      posts: [
        {
          id: 33,
          author: "pedal.exe",
          writerId: "pedal",
          title: "",
          createdAt: now - 2 * hour,
          likes: 473,
          body: "sorry where’s the big duck",
          replies: [
            reply(
              -2083,
              "pedal.exe",
              11 * minute,
              "i’ve been following a real duck for 20 mins",
            ),
            reply(-2084, "Ari", 35 * minute, "it’s a pub babe"),
            reply(-2085, "Kit", hour, stickers.penguin),
          ],
        },
      ],
    },
    {
      groupId: "lost-media",
      group: "Lost Media",
      population: 392_058,
      charter: {
        purpose:
          "Finding local TV, deleted videos, unsigned bands and the advert that made you scared of boilers.",
        articles: [
          {
            subject: "Sources",
            provision:
              "Log where you’ve already looked. Ask before contacting anyone who appeared in a recording.",
          },
        ],
      },
      motions: [
        {
          id: 142,
          author: "filmgrain_",
          createdAt: now - 28 * hour,
          title: "Give each search a public list of dead ends.",
          body: "Eleven of us have emailed the same retired weatherman since Monday. He’s started signing off “still no, Graham”.",
          status: "Open",
          ...closingIn(now, 20),
          yes: 39413,
          no: 5842,
          publicYes: 28673,
          publicNo: 471,
          replies: [
            reply(
              -2091,
              "Bea",
              hour,
              "i’ve got a spreadsheet going. please stop adding graham",
            ),
          ],
        },
        {
          id: 151,
          author: "Ravi",
          createdAt: now - 38 * day,
          title: "Buy a working MiniDV deck for the tape library.",
          body: "The youth centre offered us the cupboard of tapes under the stairs. £120 from the donations pot gets us a deck and cables.",
          status: "Passed",
          closes: "",
          yes: 96754,
          no: 12492,
          publicYes: 20334,
          publicNo: 475,
          replies: [
            reply(
              -2092,
              "em_35mm",
              36 * day,
              "i can pick up thursday, just need a postcode",
            ),
          ],
        },
      ],
      posts: [
        {
          id: 34,
          author: "em_35mm",
          writerId: "em",
          title: "Found the last 40 seconds of the school disco tape",
          linked: 151,
          createdAt: now - 7 * hour,
          likes: 13971,
          body: "It cuts out after the raffle because that’s when my uncle thought he’d pressed record. He filmed the rest of the night with the camera off, switched it back on to go home and got 40 seconds of his own feet.\n\nYou can hear somebody at the door say “see you Monday, love”. My mum recognised her mum’s voice straight away. It’s the only recording we have of her.\n\nThanks for voting for the tape deck. I’ve played it about a hundred times.",
          replies: [
            reply(-2093, "Ravi", hour, "really glad we bought that thing"),
            reply(
              -2094,
              "Nia",
              3 * hour,
              "my dad’s on an old answerphone. it’s the casual little bits that get you",
            ),
          ],
        },
        {
          id: 35,
          author: "filmgrain_",
          writerId: "filmgrain",
          title: "",
          createdAt: now - 6 * day,
          likes: 4631,
          body: "[FOUND] creepy voice at the end of the CD saying my full name. my sister recorded over it. cheers everyone",
          replies: [
            reply(
              -2095,
              "Jay",
              4 * day,
              "six years i’ve had the original post saved",
            ),
          ],
        },
      ],
    },
    {
      groupId: "balcony",
      group: "Balcony Gardeners",
      population: 74_193,
      charter: {
        purpose:
          "Plants in rented flats. Seed swaps, pest ID and growing £2 worth of tomatoes for £87.",
        articles: [
          {
            subject: "Seed swaps",
            provision:
              "Label seeds with the variety and harvest year. Arrange collection privately.",
          },
        ],
      },
      motions: [
        {
          id: 143,
          author: "Imani",
          createdAt: now - 8 * hour,
          title: "Split the monthly plant clinic by hemisphere.",
          body: "Someone in Melbourne asked why her basil was wilting and the first six replies told her to bring it in before the frost.",
          status: "Open",
          ...closingIn(now, 40),
          yes: 7402,
          no: 2198,
          publicYes: 3768,
          publicNo: 504,
          replies: [
            reply(
              -2101,
              "Ren",
              2 * hour,
              "can we ask how many hours of sun they get too",
            ),
          ],
        },
      ],
      posts: [
        {
          id: 36,
          author: "Imani",
          writerId: "imani",
          title: "",
          createdAt: now - 9 * hour,
          likes: 3162,
          body: "neighbour’s been watering my hanging basket from upstairs all summer. just bumped into her in the lift and had to tell her it’s plastic",
          replies: [
            reply(
              -2102,
              "Jo",
              hour,
              "i’d have gone out at night and added a flower every few days",
            ),
            reply(-2103, "dani_9", 6 * hour, stickers.rain),
          ],
        },
      ],
    },
    {
      groupId: "dating-apps",
      group: "Delete the Apps",
      population: 1_802_631,
      charter: {
        purpose:
          "Dating app screenshots, profile help and the occasional departure announcement from two people at once.",
        articles: [
          {
            subject: "Screenshots",
            provision:
              "Cover names, faces, handles and workplaces before posting. No tracking down a match.",
          },
        ],
      },
      motions: [
        {
          id: 144,
          author: "liv.jpg",
          createdAt: now - 25 * minute,
          title:
            "Let people ask for profile feedback without posting their face.",
          body: "Sometimes you know the issue is the bit where you’ve written “fluent in sarcasm” in three languages.",
          status: "Open",
          ...closingIn(now, 23),
          yes: 17182,
          no: 13965,
          publicYes: 3587,
          publicNo: 1910,
          replies: [
            reply(
              -2111,
              "matt.in.ur.area",
              8 * minute,
              "ok but if you cover every face how do i tell you which guy i thought you were",
            ),
          ],
        },
        {
          id: 152,
          author: "mari.jpg",
          createdAt: now - 12 * day,
          title: "Bring back the Sunday date debrief.",
          body: "I need to know how the girl who agreed to go to a funeral as a second date got on.",
          status: "Passed",
          closes: "",
          yes: 358412,
          no: 28915,
          publicYes: 72106,
          publicNo: 2074,
          replies: [
            reply(-2112, "gabs_96", 11 * day, "lovely family. we’re mates now"),
          ],
        },
      ],
      posts: [
        {
          id: 37,
          author: "matt.in.ur.area",
          writerId: "matt",
          title: "",
          createdAt: now - 12 * minute,
          likes: 8407,
          body: "she liked the photo of me holding a fish so i sent “what a catch” and she replied “yeah my dad’s been looking for that exact spot”. i’ve been talking to her dad for 3 days now",
          replies: [
            reply(
              -2113,
              "matt.in.ur.area",
              minute,
              "saturday at 5. he’s picking me up",
              -2115,
            ),
            reply(-2114, "zoe.jpeg", 3 * minute, stickers.grinch),
            reply(-2115, "Eli", 7 * minute, "when’s the date then"),
          ],
        },
        {
          id: 38,
          author: "zoe.jpeg",
          writerId: "zoe-jpeg",
          title: "",
          createdAt: now - 15 * hour,
          likes: 51821,
          body: "date said his biggest red flag was that he’s too honest. 10 mins later the waiter said have you been here before and he said no. we work here",
          replies: [
            reply(-2116, "Pau", hour, "WE?"),
            reply(-2117, "Nell", 12 * hour, stickers.paper),
          ],
        },
      ],
    },
    {
      groupId: "airport-dads",
      group: "Airport Dads",
      population: 218_575,
      charter: {
        purpose:
          "Flight deals and trip reports from people who’ve walked to the gate to check it exists, then walked back.",
        articles: [
          {
            subject: "Fare alerts",
            provision:
              "Include both airports, dates, currency and baggage allowance. Update the post when the fare goes.",
          },
        ],
      },
      motions: [
        {
          id: 145,
          author: "tomfromwork",
          createdAt: now - 4 * hour,
          title: "Include the cost of getting to the airport in a deal.",
          body: "£13 to Milan. £84 to get to Stansted at 4am. I can see the plane from my house when it goes over.",
          status: "Open",
          ...closingIn(now, 20),
          yes: 14837,
          no: 17642,
          publicYes: 5187,
          publicNo: 2142,
          replies: [
            reply(
              -2122,
              "tomfromwork",
              12 * minute,
              "any plans at 4am on the 9th",
              -2121,
            ),
            reply(-2121, "Inez", 30 * minute, "some of us live near stansted"),
          ],
        },
      ],
      posts: [
        {
          id: 39,
          author: "Inez",
          writerId: "inez",
          title: "",
          createdAt: now - 52 * minute,
          likes: 8403,
          body: "dad just sent “through security 👍” to the family chat. he dropped us off. we’re through security. he’s at home",
          replies: [
            reply(-2123, "Lou", 7 * minute, "he’s playing career mode"),
            reply(-2124, "Theo", 31 * minute, stickers.typing),
          ],
        },
        {
          id: 40,
          author: "Noor",
          writerId: "noor",
          title: "",
          createdAt: now - 2 * day,
          likes: 927,
          body: "Lisbon update. 12 people booked, 11 boarding passes, one of us has checked in for a flight in November",
          replies: [
            reply(
              -2125,
              "Theo",
              day,
              "please can we keep this in the trip chat",
            ),
            reply(-2126, "Bea", 1.5 * day, "was it theo"),
          ],
        },
      ],
    },
  ];

  const stories: Story[] = [];
  const posts: PersonalPost[] = [];
  const charters: Record<string, GroupCharter> = {};
  for (const {
    groupId,
    group,
    population,
    charter,
    motions,
    posts: writing,
  } of groups) {
    charters[groupId] = charter;
    for (const motion of motions) {
      stories.push({
        ...motion,
        groupId,
        group,
        population,
        seats: population,
        electorate: "active_members",
      });
    }
    for (const post of writing) posts.push({ ...post, groupId });
  }
  return { stories, posts, charters };
}
