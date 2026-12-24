import { useEffect, useRef, useState, type Dispatch } from "react";
import { useLingui } from "@lingui/react/macro";
import { measureName } from "../model/writing";
import { isGroupTaken } from "../model/community";
import { petitionDetails } from "../model/institutions";
import { isElector, isMember, type Story } from "../model/ballot";
import {
  pollText,
  openBallotFor,
  measureProposal,
  type Proposal,
  type ProposalAction,
  type ProposalSeed,
} from "../model/proposal";
import type { useCommunity } from "./useCommunity";
import type { useEditionNavigation } from "./useEditionNavigation";

export function useProposal(
  proposal: Proposal,
  revise: Dispatch<ProposalAction>,
  nav: Pick<
    ReturnType<typeof useEditionNavigation>,
    | "show"
    | "jump"
    | "say"
    | "panel"
    | "page"
    | "resumeProposal"
    | "groupOrigin"
  >,
  community: Pick<
    ReturnType<typeof useCommunity>,
    | "stories"
    | "name"
    | "propose"
    | "cancelPublish"
    | "charters"
    | "usesDemoProfiles"
  >,
  current: Story,
) {
  const { t } = useLingui();
  const { name, stories, propose } = community;
  const { show, jump, say, page } = nav;
  const generalIdeas = [
    t`Whoever sends the last ‘where are we going?’ has to pick the restaurant.`,
    t`Give every housemate one veto over the party playlist.`,
    t`The person who finishes the milk buys the next carton.`,
  ];
  const { draft, reason, source, polled, count, draftCount } = proposal;
  const ownGroups = [
    ...new Map(
      stories
        .filter((story) => isMember(story, name))
        .map(({ groupId, group, electorate, population, members }) => [
          groupId,
          {
            id: groupId,
            name: group,
            citizenVote: Boolean(electorate && population),
            voters:
              !electorate && members && members.length <= 8
                ? members
                : undefined,
            population,
            petition:
              community.usesDemoProfiles && population && electorate
                ? petitionDetails(
                    community.charters?.[groupId]?.institutions,
                    name,
                  )
                : undefined,
          },
        ]),
    ).values(),
  ];
  // Suggest a sole membership only while choosing who votes. Signing in
  // elsewhere must leave the private draft's letterhead unchanged.
  const destination = proposal.group
    ? ownGroups.find((entry) => entry.name === proposal.group)
    : page === "publish" &&
        proposal.newGroupName === undefined &&
        ownGroups.length === 1 &&
        ownGroups[0].name !== source
      ? ownGroups[0]
      : undefined;
  const council = Boolean(destination?.petition && proposal.council);
  const duplicate = openBallotFor(stories, destination?.id, draft);
  const original =
    !destination && proposal.newGroupName === undefined && source
      ? openBallotFor(
          stories,
          ownGroups.find((item) => item.name === source)?.id,
          draft,
        )
      : undefined;
  const group = destination?.name ?? proposal.newGroupName ?? "";
  const setGroup = (
    selected?: string,
    petition = selected === destination?.name && council,
  ) =>
    revise(
      selected
        ? { type: "group", group: selected, council: petition }
        : { type: "nameGroup", value: proposal.newGroupName ?? "" },
    );

  const { cancelPublish } = community;
  // Only a filing attempt can leave a pending request or an error to clear.
  // Resetting idle state on every keystroke can exhaust React’s update limit.
  const attemptedPublish = useRef(false);
  useEffect(
    () => () => {
      if (!attemptedPublish.current) return;
      attemptedPublish.current = false;
      cancelPublish();
    },
    [cancelPublish, page, nav.panel, name, proposal],
  );
  const [replacement, setReplacement] = useState<
    ProposalSeed & { changeAudience?: boolean }
  >({});
  const [sample, setSample] = useState(0);

  function confirmReplacement(seed: ProposalSeed) {
    setReplacement(seed);
    show("replace");
  }

  function startDraft(seed: ProposalSeed) {
    revise({ type: "start", ...seed });
    show("write");
  }

  function write(seed?: ProposalSeed) {
    if (draft || reason) {
      const continuingGroup =
        page === "group" &&
        !nav.panel &&
        seed?.group === current.group &&
        destination?.id === current.groupId;
      if (
        seed?.group &&
        (seed.council
          ? !council || !continuingGroup
          : continuingGroup && council)
      ) {
        setReplacement({ ...seed, changeAudience: true });
        show("replace");
      } else if (seed && !continuingGroup) confirmReplacement(seed);
      else nav.resumeProposal();
      return;
    }
    const localGroup =
      page === "group" && isMember(current, name) ? current.group : "";
    startDraft(seed ?? { group: localGroup });
  }
  const poll = pollText(
    proposal,
    t`Should we make this a rule?`,
    t`Reply aye or nay in this chat.`,
  );
  const groupCount = measureName(group, "group");
  const groupName = groupCount.excess ? "" : group.trim();
  const taken = isGroupTaken(stories, groupName, destination ? name : "");
  async function publish() {
    if (
      !name ||
      !groupName ||
      duplicate ||
      taken ||
      !measureProposal(proposal).ready
    )
      return;
    attemptedPublish.current = true;
    const story = await propose({
      draft,
      reason,
      source,
      group,
      groupId: destination?.id,
      ...(council ? { council } : {}),
    });
    if (!story) return;
    // Older group links identify a motion in the group by number.
    const origin =
      typeof nav.groupOrigin === "number" ? current.groupId : nav.groupOrigin;
    jump(story.id, origin === story.groupId ? origin : undefined);
    revise({ type: "reset" });
    say(
      council && !isElector(story, name)
        ? t`Motion filed. Only councillors vote. You can join the discussion.`
        : t`Motion filed. Your ballot is ready.`,
      "announce",
    );
  }

  function suggestIdea() {
    const local = council
      ? destination?.petition?.proposals
      : destination && community.charters?.[destination.id]?.proposals;
    const suggestions = local?.length ? local : generalIdeas;
    const idea = suggestions[sample % suggestions.length];
    setSample((sample + 1) % suggestions.length);
    if (
      (draft.trim() && !suggestions.includes(draft)) ||
      reason.trim() ||
      polled
    ) {
      confirmReplacement({
        draft: idea,
        group: destination?.name,
        council,
        newGroupName: proposal.newGroupName,
      });
    } else {
      revise({ type: "edit", changes: { draft: idea, source: "" } });
    }
  }
  function newDraft() {
    confirmReplacement({});
  }
  return {
    suggestIdea,
    draft,
    reason,
    group,
    source,
    polled,
    count,
    draftCount,
    setGroup,
    council,
    revise,
    write,
    startDraft,
    replacement,
    newDraft,
    poll,
    groupName,
    groupCount,
    ownGroups,
    destination,
    duplicate,
    original,
    taken,
    publish,
  };
}
