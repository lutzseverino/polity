import { useLingui } from "@lingui/react/macro";
import { focusAfterUnsave, focusReplyComposer } from "./focus";
import { useDraftWarning } from "./useDraftWarning";
import { useSignupActions } from "./useSignupActions";
import { usePaperLaunch } from "./usePaperLaunch";
import { useEditionAccount } from "./useEditionAccount";
import { useGroupRegister } from "./useGroupRegister";
import { useEditionRefresh } from "./useEditionRefresh";
import { useProposal } from "./useProposal";
import { publishedLinks } from "../model/editionLinks";
import { type EditionData, type CommunityService } from "../model/community";

import {
  type ProposalAction,
  startProposal,
  reviseProposal,
  measureProposal,
} from "../model/proposal";
import { emptyPost } from "../model/posts";

import { useReducer, useMemo, useState } from "react";

import type { EditionNavigation } from "../model/navigation";
import { useEditionNavigation } from "./useEditionNavigation";
import { useCommunity } from "./useCommunity";

export function useEdition(
  navigation: EditionNavigation,
  initial: EditionData,
  service?: CommunityService,
) {
  const { t } = useLingui();
  const paperLaunch = usePaperLaunch();
  const [readingDepth, setReadingDepth] = useState<Record<string, number>>({});

  const [proposal, dispatch] = useReducer(reviseProposal, undefined, () =>
    startProposal(),
  );
  const { count } = proposal;
  const { ready } = measureProposal(proposal);
  const community = useCommunity(initial, service);
  const canLink = useMemo(
    () => publishedLinks(community.stories, community.posts),
    [community.stories, community.posts],
  );
  const reader = useEditionNavigation(
    navigation,
    () => dispatch({ type: "preview" }),
    {
      hasDraft: ready,
      hasTally: !!count,
      signedIn: !!community.name,
    },
    canLink,
  );
  const [choice, choose] = useState<"post" | "motion">();
  const refresh = useEditionRefresh(reader, community, service);
  const nav = { ...reader, canLink, ...refresh };
  function revise(action: ProposalAction) {
    if (action.type === "start" || action.type === "reset") {
      nav.resetDraftVisits();
      choose(action.type === "start" ? "motion" : undefined);
    }
    dispatch(action);
  }
  const { show, openPage, selected, page } = nav;
  const { stories, posts, draftPost, editPost, hasDraft } = community;
  const writingMode =
    choice ??
    ((proposal.draft || proposal.reason) && !hasDraft ? "motion" : "post");
  const story = stories.find((item) =>
    page === "group" && typeof selected === "string"
      ? item.groupId === selected
      : item.id === selected,
  );
  const invalidStory =
    !!page && ["story", "reply", "group", "decision"].includes(page) && !story;
  const current = story ?? stories[0];
  const selectedPost = posts.find((post) => post.id === selected);
  const selectedWriterId =
    page === "author"
      ? typeof selected === "number"
        ? selectedPost?.writerId
        : selected
      : undefined;
  const selectedWriter = selectedWriterId
    ? (posts.find((post) => post.writerId === selectedWriterId)?.author ??
      Object.keys(community.profiles).find(
        (profile) => community.profiles[profile].id === selectedWriterId,
      ))
    : undefined;

  const composer = useProposal(proposal, revise, nav, community, current);
  const register = useGroupRegister(navigation, nav, current, community.me.id);
  const hasUnpublishedWork = Boolean(
    hasDraft ||
    proposal.reason ||
    proposal.draft ||
    community.pendingEdit ||
    community.hasUnsentReply ||
    register.officeElectionCandidacies.hasDraft(community.name),
  );
  useDraftWarning(hasUnpublishedWork, navigation.guardExit);
  const profile = useEditionAccount(
    nav,
    community,
    current?.groupId,
    ready,
    () => {
      register.officeElectionCandidacies.clearDrafts(community.name);
      revise({ type: "reset" });
    },
  );
  function save(kind: "post" | "motion", id: number) {
    const { me } = community;
    const saved = kind === "post" ? me.savedPosts : me.saved;
    const removing = saved.includes(id);
    if (removing && !page && nav.section === "Saved")
      focusAfterUnsave(kind, id);
    if (kind === "post") community.savePost(id);
    else community.saveMotion(id);
    nav.say(removing ? t`Removed from Saved` : t`Saved for later`, "announce");
  }

  function writePost(linked?: number) {
    const groupId = page === "group" ? story?.groupId : undefined;
    const changingSubject =
      (linked !== undefined && linked !== draftPost.linked) ||
      (groupId !== undefined && groupId !== draftPost.groupId);
    if (hasDraft && changingSubject && !nav.editor) {
      show("switchPost");
      return;
    }
    if (!hasDraft)
      editPost({
        ...emptyPost,
        linked,
        groupId,
      });
    choose("post");
    openPage("writer");
  }

  const { guard, signupReason } = useSignupActions(
    {
      community,
      beginReply: (kind: "post" | "motion", id: number, parentId?: number) => {
        // Feed, result and discussion actions share one signup continuation.
        // Navigation focuses a newly mounted thread. In-place replies also
        // restore the specific recipient before focusing the field.
        if (kind === "post" && (page !== "post" || selected !== id)) {
          openPage("post", id, { postView: "reply" });
          return;
        }
        if (
          kind === "motion" &&
          ((page !== "story" && page !== "reply") || selected !== id)
        ) {
          openPage("reply", id);
          return;
        }
        const thread =
          kind === "post"
            ? selectedPost && community.postDiscussion(selectedPost)
            : story && community.motionDiscussion(story);
        if (!thread) return;
        thread.onRecipient(parentId);
        requestAnimationFrame(() => focusReplyComposer(kind));
      },
      designFlag: () => show("flag"),
      write: composer.write,
      writePost,
      savePost: (id: number) => save("post", id),
      saveMotion: (id: number) => save("motion", id),
    },
    community.name,
    nav.panel,
    () => show("signup"),
  );
  const beginReply = guard((a) => a.beginReply, t`Sign up to reply.`);
  return {
    signupReason,
    hasUnpublishedWork,
    paperLaunch,
    writingMode,
    choose,
    ...register,
    ...profile,
    readingDepth,
    rememberDepth: (id: string, length: number) =>
      setReadingDepth((previous) => ({ ...previous, [id]: length })),
    // A saved result URL may refer to a motion that is still open.
    nav: {
      ...nav,
      page:
        page === "decision" && story?.status === "Open"
          ? ("story" as const)
          : page,
      guestReply: community.name ? undefined : beginReply,
    },
    community: {
      ...community,
      followGroup: guard(
        (a) => a.community.followGroup,
        t`Sign up to follow this group.`,
      ),
      followWriter: guard(
        (a) => a.community.followWriter,
        t`Sign up to follow this writer.`,
      ),
      likePost: guard(
        (a) => a.community.likePost,
        t`Sign up to add your like.`,
      ),
      take: guard(
        (a) => a.community.take,
        t`Sign up to share your opinion. Choose your answer again after signup.`,
        "ask-again",
      ),
      savePost: guard((a) => a.savePost, t`Sign up to save this for later.`),
      saveMotion: guard(
        (a) => a.saveMotion,
        t`Sign up to save this for later.`,
      ),
    },
    ...composer,
    designFlag: guard((a) => a.designFlag, t`Sign up to try a flag design.`),
    beginReply,
    write: guard((a) => a.write, t`Sign up to draft a motion.`),
    writePost: guard((a) => a.writePost, t`Sign up to start writing.`),
    invalidStory,
    selectedPost,
    selectedWriter,
    selectedWriterId,
    current,
  };
}
export type Edition = ReturnType<typeof useEdition>;
