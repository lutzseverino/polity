import { demoCommunity } from "../model/demoEdition";
import {
  type CommunityService,
  type MotionService,
  type EditionData,
} from "../model/community";
import type { MotionDraft } from "../model/proposal";
import { useCommunityAction } from "./useCommunityAction";
import { claimGuestActivity } from "../model/guestActivity";
import { useDiscussion, type UndoAction } from "./useDiscussion";
import { useWriting } from "./useWriting";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useActivity } from "./useActivity";
import type { ActivityService } from "../model/activity";
import {
  blank,
  applyDecision,
  clearTakes,
  deadlineReached,
  resultOf,
  type Reader,
  type Story,
  isMember,
  isElector,
  type Side,
} from "../model/ballot";

function toggle<T>(list: T[], v: T) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}
export function useCommunity(
  initial: EditionData,
  service?: MotionService & ActivityService,
) {
  const [publication, setPublication] = useState(initial);
  const [stories, setStories] = useState(initial.stories);
  const [profiles, setProfiles] = useState(initial.profiles);
  const [name, setName] = useState(initial.name);
  const { record, status: syncStatus, retry } = useActivity(service);
  const community = service ?? demoCommunity(stories, profiles, name);
  const publishing = useCommunityAction();
  const voting = useCommunityAction();
  const me = profiles[name];
  const author = name || "Guest";
  const [undo, setUndo] = useState<UndoAction | null>(null);
  const writing = useWriting(initial.posts, record, author, me.id, setUndo);
  const { posts, editPost, draftPost, hasDraft } = writing;
  const discussion = useDiscussion({
    kind: "motion",
    writerId: me.id,
    record,
    author,
    change,
    offerUndo: setUndo,
  });
  // Local writes take precedence over a stale response. Reload only the
  // published data, leaving draft editors and the user's location mounted.
  const reading = useRef<AbortController | null>(null);
  useLayoutEffect(
    () => () => {
      reading.current?.abort();
      reading.current = null;
    },
    [
      service,
      stories,
      profiles,
      posts,
      name,
      syncStatus,
      publishing.status,
      voting.status,
    ],
  );
  async function reload(source: Pick<CommunityService, "load">) {
    if (
      syncStatus !== "idle" ||
      publishing.status === "pending" ||
      voting.status === "pending"
    )
      return "busy";
    reading.current?.abort();
    const controller = new AbortController();
    reading.current = controller;
    try {
      const fresh = await source.load(controller.signal);
      if (controller.signal.aborted) return;
      if (fresh.name !== name || fresh.profiles[name]?.id !== me.id)
        return "changed";
      setPublication(fresh);
      setStories(fresh.stories);
      setProfiles(fresh.profiles);
      writing.replacePosts(fresh.posts);
      return "loaded";
    } catch {
      if (!controller.signal.aborted) return "failed";
    } finally {
      if (reading.current === controller) reading.current = null;
    }
  }
  function change(id: number, fn: (m: Story) => Story) {
    setStories((ms) => ms.map((m) => (m.id === id ? fn(m) : m)));
  }
  function update(edit: (reader: Reader) => Reader) {
    setProfiles((current) => ({ ...current, [name]: edit(current[name]) }));
  }
  // The demo closes all due ballots together when a sleeping tab resumes.
  // Live editions only change status when the service certifies the result.
  const nextDeadline = service
    ? Infinity
    : stories.reduce(
        (next, story) =>
          story.status === "Open" && story.closesAt !== undefined
            ? Math.min(next, story.closesAt)
            : next,
        Infinity,
      );
  const settle = useEffectEvent(() => {
    if (service) return;
    const now = Date.now();
    const due = stories.filter((story) => deadlineReached(story, now));
    if (!due.length) return;
    setStories((current) =>
      current.map((story) =>
        deadlineReached(story, now)
          ? {
              ...applyDecision(story, { status: resultOf(story) }),
              decisionShareable: false,
            }
          : story,
      ),
    );
    setProfiles((current) =>
      due.reduce((all, story) => clearTakes(all, story.id), current),
    );
  });
  useEffect(() => {
    if (!Number.isFinite(nextDeadline)) return;
    function check() {
      if (Date.now() >= nextDeadline) settle();
    }
    const timer = window.setTimeout(
      check,
      Math.max(0, nextDeadline - Date.now()),
    );
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [nextDeadline]);

  function take(m: Story, s: Side) {
    if (isElector(m, name) || (!service && deadlineReached(m, Date.now())))
      return;
    const old = me.takes[m.id],
      next = old === s ? undefined : s;
    record({
      type: "opinion",
      id: m.id,
      question: m.status === "Open" ? "motion" : "decision",
      side: next ?? null,
    });
    update((reader) => ({
      ...reader,
      takes: { ...reader.takes, [m.id]: next },
    }));
    change(m.id, (x) => ({
      ...x,
      publicYes: x.publicYes + Number(next === "Aye") - Number(old === "Aye"),
      publicNo: x.publicNo + Number(next === "Nay") - Number(old === "Nay"),
    }));
  }
  function signIn(n: string, claimPosts = false, requestedGroup?: string) {
    const existing = Object.hasOwn(profiles, n);
    const profile = existing
      ? profiles[n]
      : {
          ...blank(`writer-${crypto.randomUUID()}`),
          requests: requestedGroup && !service ? [requestedGroup] : [],
        };
    const merged = claimGuestActivity(
      profiles[""],
      profile,
      stories,
      posts,
      claimPosts && !existing ? { writerId: profile.id, author: n } : undefined,
      n,
    );
    setUndo(null);
    // An edition can switch demo identities without resetting published
    // totals. Never carry the previous reader’s own vote into the next one.
    setStories(
      service
        ? merged.stories
        : merged.stories.map((s) => ({
            ...s,
            vote: profile.demoVotes?.[s.id],
          })),
    );
    writing.replacePosts(merged.posts);
    setProfiles({ ...profiles, "": blank(), [n]: merged.reader });
    writing.clearEdits();
    discussion.clearEdits();
    setName(n);
  }
  function signOut() {
    if (!service)
      setStories((old) => old.map((s) => ({ ...s, vote: undefined })));
    setName("");
    writing.clearDrafts();
    discussion.clear();
    setUndo(null);
  }
  const hasUnsentReply = discussion.hasDraft || writing.discussion.hasDraft;
  function savePost(id: number) {
    record({
      type: "save",
      item: { kind: "post", id },
      active: !me.savedPosts.includes(id),
    });
    update((reader) => ({
      ...reader,
      savedPosts: toggle(reader.savedPosts, id),
    }));
  }
  function likePost(id: number) {
    record({ type: "like", id, active: !me.liked.includes(id) });
    writing.adjustLikes(id, me.liked.includes(id) ? -1 : 1);
    update((reader) => ({ ...reader, liked: toggle(reader.liked, id) }));
  }
  async function propose({
    draft,
    group,
    groupId,
    council,
    reason,
    source,
  }: MotionDraft) {
    const story = await publishing.run((signal) =>
      community.publish(
        {
          draft,
          group,
          ...(groupId ? { groupId } : {}),
          ...(council ? { council } : {}),
          reason,
          source,
        },
        signal,
      ),
    );
    if (!story) return;
    setStories((old) => [story, ...old]);
    update((reader) => ({
      ...reader,
      following: [...new Set([...reader.following, story.groupId])],
    }));
    return story;
  }
  async function vote(id: number, side: Side) {
    const motion = stories.find((story) => story.id === id);
    if (motion?.status !== "Open" || motion.vote || !isElector(motion, name))
      return false;
    const result = await voting.run((signal) =>
      community.vote(id, side, signal),
    );
    if (!result) return false;
    if (!service)
      update((reader) => ({
        ...reader,
        demoVotes: { ...reader.demoVotes, [id]: side },
      }));
    if (result.status === "Open") {
      change(id, (story) => ({ ...story, ...result }));
      return true;
    }
    setProfiles((current) => clearTakes(current, id));
    change(id, (story) => ({
      ...applyDecision(story, result),
      decisionShareable: !!service,
    }));
    return true;
  }

  return {
    name,
    reload,
    charters: publication.charters,
    reservedNames: publication.reservedNames ?? [],
    usesDemoProfiles: !service,
    syncStatus,
    retry,
    me,
    profiles,
    draftPost,
    editPost,
    hasDraft,
    hasUnsentReply,
    postEdits: writing.postEdits,
    pendingEdit:
      writing.pendingEdit ??
      writing.discussion.pendingEdit ??
      discussion.pendingEdit,
    hasByline: (writerId: string) =>
      posts.some((post) => post.writerId === writerId) ||
      Object.values(profiles).some((profile) => profile.id === writerId),
    undo,
    dismissUndo: () => setUndo(null),
    posts,
    stories,
    propose,
    publishStatus: publishing.status,
    cancelPublish: publishing.cancel,
    take,
    savePost,
    likePost,
    requestMembership: (groupId: string) => {
      if (
        !name ||
        stories.some((s) => s.groupId === groupId && isMember(s, name))
      )
        return;
      record({
        type: "membership.request",
        groupId,
        active: !me.requests.includes(groupId),
      });
      update((reader) => ({
        ...reader,
        requests: toggle(reader.requests, groupId),
      }));
    },
    followGroup: (group: string) => {
      record({
        type: "follow",
        kind: "group",
        id: group,
        active: !me.following.includes(group),
      });
      update((reader) => ({
        ...reader,
        following: toggle(reader.following, group),
      }));
    },
    followWriter: (writer: string) => {
      record({
        type: "follow",
        kind: "writer",
        id: writer,
        active: !me.authors.includes(writer),
      });
      update((reader) => ({
        ...reader,
        authors: toggle(reader.authors, writer),
      }));
    },
    saveMotion: (id: number) => {
      record({
        type: "save",
        item: { kind: "motion", id },
        active: !me.saved.includes(id),
      });
      update((reader) => ({ ...reader, saved: toggle(reader.saved, id) }));
    },
    publishPost: writing.publishPost,
    revisePost: writing.revisePost,
    deletePost: writing.deletePost,
    postDiscussion: writing.discussion.forThread,
    motionDiscussion: discussion.forThread,
    signIn,
    signOut,
    vote,
    voteStatus: voting.status,
    cancelVote: voting.cancel,
  };
}
