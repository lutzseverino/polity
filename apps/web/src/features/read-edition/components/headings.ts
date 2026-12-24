import { useLingui } from "@lingui/react/macro";

import { useMotionLabels } from "./useMotionLabels";
import type { Edition } from "../hooks/useEdition";
import type { Page, Panel } from "../model/navigation";

export function useHeadings({
  current,
  selectedPost,
  selectedWriter,
  invalidStory,
  ownGroups,
  replacement,
  council,
  destination,
  community: { usesDemoProfiles, name },
  nav: { reveal, editor },
}: Edition) {
  const { t } = useLingui();
  const { electorate } = useMotionLabels();
  const { title, group, author } = current ?? {
    title: "",
    group: "",
    author: "",
  };
  const titles: Record<Panel, [string, string]> = {
    filing: [t`Official motion`, title],
    flag: [
      t`Design a flag`,
      t`Only you see this preview. Reload to restore the original.`,
    ],
    create: [t`New`, t`Separate drafts are kept until you reload.`],
    discard: [
      t`Discard unfinished work?`,
      t`Logging out clears draft proposals, chat tallies, unfinished posts, nomination drafts, edits and replies. Published writing stays public in this demo.`,
    ],
    story: [title, t`${group} · Proposed by ${author}`],
    edition: reveal
      ? [
          current.status === "Open"
            ? t`Vote recorded`
            : current.status === "Passed"
              ? t`Motion passed`
              : t`Motion rejected`,
          current.vote === "Aye" ? t`You voted aye.` : t`You voted nay.`,
        ]
      : [
          t`Share result`,
          t`The image and text include the group, motion and totals. Individual votes stay with members.`,
        ],
    count: [
      t`How did they vote?`,
      destination?.citizenVote
        ? t`Enter the replies from your chat. This informal tally stays on this page and never counts toward the official vote.`
        : t`Enter the replies from your chat. This informal tally stays on this page and never counts as a member vote.`,
    ],
    receipt: [
      t`Your chat result`,
      t`This informal tally stays with your draft until you edit it, file the motion or reload.`,
    ],
    invite: [
      t`Invite your friends`,
      t`Preview how friends join the group. This demo invitation stays here.`,
    ],
    help: [
      t`How Polity works`,
      t`A motion asks a group to decide a rule. The ballot says who votes.`,
    ],
    login: [
      t`Log in`,
      usesDemoProfiles
        ? t`Choose a demo profile to try voting as a member.`
        : t`Sign in to Polity.`,
    ],
    join: [
      t`Ask to join ${group}`,
      t`Choose a public pen name. This demo marks your request as pending. Nothing is sent to the group.`,
    ],
    signup: [
      t`Sign up`,
      usesDemoProfiles
        ? t`Choose a public pen name for this demo.`
        : t`Create a Polity account.`,
    ],
    account:
      !name && usesDemoProfiles
        ? [
            t`Reading as a guest`,
            t`Sign up to post under your own name, or log in to vote as a member. Demo profiles reset on reload.`,
          ]
        : [
            t`Your profile`,
            usesDemoProfiles
              ? t`This demo profile lasts until you reload this page.`
              : t`Manage your Polity account.`,
          ],
    search: [
      t`Search Polity`,
      t`Find a group, motion, post, author or public office.`,
    ],
    reply: [t`Discussion · ${title}`, title],
    switchPost: [
      t`You have an unfinished post`,
      t`Keep writing your draft or discard it to start a new post.`,
    ],
    discardDraft:
      editor === "writer"
        ? [
            t`Discard this post?`,
            t`This clears your draft post. Nothing will be published.`,
          ]
        : [
            t`Discard this proposal?`,
            t`This clears your draft and any chat tally. Nothing will be filed.`,
          ],
    replace: replacement.changeAudience
      ? [
          replacement.council
            ? t`Use your draft for a petition?`
            : t`Use your draft for a citizen vote?`,
          replacement.council
            ? t`Only councillors at ${replacement.group} could vote. Your text, reasons and chat tally stay with the draft.`
            : t`All eligible citizens of ${replacement.group} could vote. Your text, reasons and chat tally stay with the draft.`,
        ]
      : [
          t`Replace your draft?`,
          t`Replacing your proposal clears its explanation and any chat tally.`,
        ],
    choose: [
      t`Review your motion`,
      council
        ? t`This petition is private. Try a chat poll or send it to the council for a vote.`
        : destination?.citizenVote
          ? t`This draft is private. Choose an informal chat poll or a citizen vote.`
          : t`This draft is private. Choose an informal chat poll or a member vote.`,
    ],
    write: [
      t`New motion`,
      t`State the proposed rule in one sentence. You can review it before filing.`,
    ],
    poll: [
      t`Ready for the group chat`,
      t`Copy the poll to your group chat. Friends reply in that chat. Only you enter the totals here.`,
    ],
    publish: council
      ? [
          t`File a petition`,
          t`Sending your petition opens a council vote. The motion and your pen name will be public in this demo.`,
        ]
      : [
          ownGroups.length ? t`File a motion` : t`Start a group`,
          destination?.citizenVote
            ? t`Filing opens the citizen vote. The motion and your pen name will be public in this demo.`
            : t`Filing opens the member vote. The motion and your pen name will be public in this demo.`,
        ],
    group: [group, t`Public group`],
    ballot: [
      current ? electorate(current).title : t`Your ballot`,
      current && current.status !== "Open"
        ? t`Voting has closed.`
        : usesDemoProfiles && current?.electorate && current.population
          ? t`Choose a side, then confirm. Your vote is final. Others can still vote.`
          : usesDemoProfiles
            ? t`Confirm to cast your final vote. Members can see it. Other demo votes follow immediately.`
            : t`Choose a side, then confirm. Your vote is final and visible to members.`,
    ],
  };

  function pageHeading(page: Page) {
    if (invalidStory) return t`Unavailable`;
    switch (page) {
      case "groups":
        return t`All groups`;
      case "desk":
        return t`Your desk`;
      case "writer":
        return t`Write a post`;
      case "post":
        if (!selectedPost) return t`Post unavailable`;
        return selectedPost.title || t`Post by ${selectedPost.author}`;
      case "author":
        return selectedWriter || t`Author unavailable`;
      case "decision":
        return t`Decision on ${title}`;
      case "backchat":
        return t`Posts and articles`;
      case "story":
      case "group":
      case "poll":
      case "publish":
      case "receipt":
      case "reply":
      case "count":
      case "choose":
      case "write":
        return titles[page][0];
    }
  }
  return { titles, pageHeading };
}
