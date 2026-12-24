import { imageReply, stickers, type Sticker } from "./stickers";
import { hour, minute } from "./time";
import type { Reply } from "./replies";
import { measurePost } from "./writing";

export type PersonalPost = {
  shareable?: boolean;
  sticker?: Sticker;
  id: number;
  title: string;
  body: string;
  writerId: string;
  author: string;
  createdAt: number;
  groupId?: string;
  linked?: number;
  likes: number;
  replies: Reply[];
};

export type Byline = Pick<PersonalPost, "writerId" | "author">;
export type PostDraft = Pick<
  PersonalPost,
  "title" | "body" | "linked" | "groupId"
>;
export function postDraft({
  title,
  body,
  linked,
  groupId,
}: PersonalPost): PostDraft {
  return { title, body, linked, groupId };
}
export const emptyPost: PostDraft = { body: "", title: "" };
export function demoPosts(now: number): PersonalPost[] {
  return [
    {
      id: 3,
      writerId: "theo",
      author: "Theo",
      createdAt: now - 6 * minute,
      title: "",
      body: "inez why does row 14 of the spreadsheet say i’m picking theo up from the airport",
      sticker: stickers.driver,
      linked: 126,
      likes: 14,
      replies: [
        {
          id: 1,
          author: "Inez",
          createdAt: now - 3 * minute,
          text: "circle round til you see yourself x",
        },
        {
          id: -8,
          author: "Kit",
          ...imageReply(stickers.paper),
          createdAt: now - 3.5 * minute,
        },
        {
          id: 0,
          author: "sami.mp4",
          ...imageReply(stickers.laugh),
          createdAt: now - 4 * minute,
        },
        {
          id: -1,
          author: "Theo",
          text: "i’m theo",
          writerId: "theo",
          createdAt: now - 5 * minute,
        },
      ],
    },
    {
      id: 9,
      writerId: "noor",
      author: "Noor",
      title: "",
      body: "for legal reasons i’d like to know when we started reverse image searching each other in this group",
      sticker: stickers.lawyer,
      createdAt: now - 9 * minute,
      linked: 126,
      likes: 31,
      replies: [
        {
          id: -30,
          author: "Inez",
          text: "the board was in german babe",
          createdAt: now - 3 * minute,
        },
        {
          id: -31,
          author: "tomfromwork",
          ...imageReply(stickers.typing),
          createdAt: now - 6 * minute,
        },
        {
          id: -32,
          author: "gabs_96",
          text: "you can see the twin towers in your new york one too",
          createdAt: now - 7 * minute,
        },
      ],
    },
    {
      id: 2,
      writerId: "ada",
      author: "Ada",
      createdAt: now - hour,
      title: "The last Sunday we wore number nine",
      body: "I got the number nine shirt at 19 because I turned up late and it was the only one left. The previous owner had put it through the dryer with a pack of chewing gum. For six years, if it rained, I smelled like a Mojito.\n\nOn Sunday their centre back grabbed the collar and the entire shirt came off in his hand. He said sorry. I said it was fine. Then he folded it.\n\nI cannot explain how long it takes to watch a man fold your shirt while the ball is still in play.\n\nWe conceded. Someone’s mum got the whole thing in portrait mode. I’ve watched it 46 times. He does the sleeves first.",
      linked: 124,
      likes: 32,
      replies: [
        {
          id: 1,
          author: "Nico",
          createdAt: now - 24 * minute,
          text: "he’s just followed the club account",
        },
        {
          id: -10,
          author: "dani_9",
          text: "please take the slow mo down my dad’s made it his lock screen",
          createdAt: now - 33 * minute,
        },
      ],
    },
    {
      id: 1,
      writerId: "sal",
      author: "Sal",
      createdAt: now - 3 * hour,
      title: "",
      body: "£850 pcm. bright double. very social house. available as soon as kit gets up",
      sticker: stickers.grinch,
      likes: 7,
      replies: [
        {
          id: -19,
          author: "liv.jpg",
          text: "is the man in the pictures staying",
          createdAt: now - 16 * minute,
        },
        {
          id: -11,
          author: "Kit",
          text: "delete this. my landlord has saved it",
          createdAt: now - 48 * minute,
        },
        {
          id: -12,
          author: "Lou",
          text: "“excellent transport links” it’s on wheels",
          createdAt: now - 2 * hour,
        },
      ],
    },
    {
      id: 8,
      writerId: "ryan",
      author: "ryan.exe",
      title: "",
      body: "my ex liked my story. it was a screenshot of her liking my last story. someone come and take this phone off me",
      createdAt: now - 6 * hour,
      likes: 47,
      replies: [
        {
          id: -34,
          author: "ryan.exe",
          writerId: "ryan",
          text: "i know now",
          createdAt: now - hour,
          parentId: -33,
        },
        {
          id: -33,
          author: "liv.jpg",
          text: "you posted this to everyone btw",
          createdAt: now - 2 * hour,
        },
        {
          id: -35,
          author: "Sal",
          writerId: "sal",
          ...imageReply(stickers.witness),
          createdAt: now - 5 * hour,
        },
      ],
    },
    {
      id: 7,
      writerId: "rae",
      author: "Rae",
      title: "",
      body: "tom just requested 38p for the lime in my drink. tom i gave you a lift to your vasectomy",
      sticker: stickers.rain,
      createdAt: now - 20 * hour,
      linked: 121,
      likes: 82,
      replies: [
        {
          id: -36,
          author: "tomfromwork",
          text: "cancelled the request can you delete this please",
          createdAt: now - 17 * hour,
        },
        {
          id: -37,
          author: "sami.mp4",
          text: "return trip too or was it one way",
          createdAt: now - 18 * hour,
        },
        {
          id: -38,
          author: "Lou",
          ...imageReply(stickers.laugh),
          createdAt: now - 19 * hour,
        },
      ],
    },
  ];
}

export function nextPost(
  writerId: string,
  draft: PostDraft,
  author: string,
  id: number,
): PersonalPost | undefined {
  if (!measurePost(draft).ready) return;
  return {
    id,
    writerId,
    title: draft.title.trim(),
    body: draft.body.trim(),
    linked: draft.linked,
    groupId: draft.groupId,
    likes: 0,
    replies: [],
    author: author || "Guest",
    createdAt: Date.now(),
  };
}
