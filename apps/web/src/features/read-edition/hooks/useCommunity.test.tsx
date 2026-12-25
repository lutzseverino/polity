import { demoEdition } from "../model/demoEdition";
import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { BallotPanel } from "../components/BallotPanel";
import { LoadedEdition } from "../components/ExtraEdition";
import {
  blank,
  decide,
  type MemberDecision,
  type Story,
} from "../model/ballot";
import type { CommunityService } from "../model/community";
import { demoMotions } from "../model/motions";
import { openMotion, startProposal } from "../model/proposal";
import { useCommunity } from "./useCommunity";

const examples = demoMotions(0);

const i18n = setupI18n({ locale: "en", messages: { en: {} } });

function Wrapper({ children }: { children: ReactNode }) {
  return <I18nProvider i18n={i18n}>{children}</I18nProvider>;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const decision = decide(examples[1], { Mina: blank() }, "Aye", "Mina");

function ongoingVote() {
  const data = demoEdition();
  data.name = "Mina";
  const story = data.stories[1];
  story.members = [...(story.members ?? []), "Bea"];
  story.seats += 1;
  const service = {
    load: vi.fn<CommunityService["load"]>().mockResolvedValue(data),
    vote: vi.fn<CommunityService["vote"]>().mockResolvedValue({
      status: "Open",
      vote: "Aye",
      yes: 3,
      no: 2,
      ballots: [...(story.ballots ?? []), { name: "Mina", side: "Aye" }],
    }),
    publish: vi.fn<CommunityService["publish"]>(),
    record: vi.fn<CommunityService["record"]>().mockResolvedValue(undefined),
  };
  return { data, service, story };
}

describe("edition community actions", () => {
  it("attaches a join request only to the new demo profile and keeps the Guest byline", () => {
    const data = demoEdition();
    const { result } = renderHook(() => useCommunity(data), {
      wrapper: Wrapper,
    });
    act(() => result.current.editPost({ title: "", body: "Sunday lunch." }));
    act(() => {
      result.current.publishPost();
    });
    act(() => result.current.signIn("Sage", false, "flat-6"));
    expect(result.current.me.requests).toEqual(["flat-6"]);
    expect(result.current.posts[0]).toMatchObject({
      author: "Guest",
      body: "Sunday lunch.",
    });
    act(() => result.current.signOut());
    expect(result.current.me.requests).toEqual([]);
    act(() => result.current.signIn("Mina"));
    expect(result.current.me.requests).toEqual([]);
    act(() => result.current.signOut());
    act(() => result.current.signIn("Sage"));
    expect(result.current.me.requests).toEqual(["flat-6"]);
  });

  it("locks both choices while voting and only reveals an accepted ballot", async () => {
    const first = deferred<MemberDecision | null>();
    const vote = vi
      .fn<CommunityService["vote"]>()
      .mockReturnValueOnce(first.promise)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(decision);
    const revealVote = vi.fn();
    const service = {
      vote,
      record: vi.fn(),
      publish: vi.fn<CommunityService["publish"]>(),
    };
    function Panel() {
      const community = useCommunity(
        { ...demoEdition(), name: "Mina" },
        service,
      );
      return (
        <BallotPanel
          view="ballot"
          edition={{
            community,
            current: community.stories[1],
            nav: {
              openPage: vi.fn(),
              reveal: false,
              revealVote,
              show: vi.fn(),
            },
            write: vi.fn(),
          }}
        />
      );
    }
    const user = userEvent.setup();
    render(<Panel />, { wrapper: Wrapper });
    const aye = screen.getByRole("button", { name: "Vote aye" });
    expect(
      screen.getByRole("button", { name: "Cast final vote" }),
    ).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Vote nay" }));
    expect(
      screen.getByRole("button", { name: "Cast final vote · Nay" }),
    ).toBeEnabled();
    await user.click(aye);
    expect(aye).toHaveAttribute("aria-pressed", "true");
    expect(vote).not.toHaveBeenCalled();
    const cast = screen.getByRole("button", { name: "Cast final vote · Aye" });
    await user.click(cast);
    expect(aye).toBeDisabled();
    expect(screen.getByRole("button", { name: "Vote nay" })).toBeDisabled();
    first.resolve(null);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /wasn’t accepted/,
    );
    await user.click(cast);
    expect(await screen.findByRole("alert")).toHaveTextContent(/Try again/);
    expect(revealVote).not.toHaveBeenCalled();
    await user.click(cast);
    expect(revealVote).toHaveBeenCalledWith(125);
  });

  it("keeps members out of the reader poll, accepts one ballot and refuses a repeat", async () => {
    const { data, service, story } = ongoingVote();
    const { result } = renderHook(() => useCommunity(data, service), {
      wrapper: Wrapper,
    });
    act(() => result.current.take(story, "Nay"));
    await act(async () => {
      expect(await result.current.vote(story.id, "Aye")).toBe(true);
    });
    expect(result.current.me.takes[story.id]).toBeUndefined();
    expect(service.record).not.toHaveBeenCalled();
    expect(result.current.stories[1]).toMatchObject({
      status: "Open",
      closesAt: story.closesAt,
      vote: "Aye",
      yes: 3,
      no: 2,
      publicYes: story.publicYes,
      publicNo: story.publicNo,
    });
    expect(result.current.stories[1].decisionShareable).toBeFalsy();
    await act(async () => {
      expect(await result.current.vote(story.id, "Nay")).toBe(false);
    });
    expect(service.vote).toHaveBeenCalledTimes(1);
  });

  it("shows a recorded vote across the ballot, motion, group and feed while voting continues", async () => {
    const { data, service } = ongoingVote();
    const user = userEvent.setup();
    render(
      <LoadedEdition
        initial={data}
        service={service}
        navigation={{
          read: () => undefined,
          href: ({ page, id }) => `/${page}/${id}`,
          write: vi.fn(),
          listen: () => () => {},
          back: vi.fn(),
          go: vi.fn(),
        }}
      />,
      { wrapper: Wrapper },
    );
    const click = async (name: string) =>
      user.click(await screen.findByRole("button", { name }));
    await click("Cast your vote");
    await click("Vote aye");
    await click("Cast final vote · Aye");
    const receipt = within(
      await screen.findByRole("dialog", { name: "Vote recorded" }),
    );
    await waitFor(() =>
      expect(
        receipt.getByRole("heading", { name: "Vote recorded" }),
      ).toHaveFocus(),
    );
    expect(receipt.getByText("9h left")).toBeVisible();
    expect(receipt.getByText(/You voted aye/)).toBeVisible();
    expect(
      receipt.queryByRole("button", { name: /vote (aye|nay)|result/i }),
    ).toBeNull();
    await click("View motion");
    expect(await screen.findByText("You voted aye")).toBeVisible();
    expect(screen.getByText("3 aye, 2 nay")).toBeInTheDocument();
    expect(screen.queryByText("Cast your vote")).toBeNull();
    await user.click(screen.getByRole("button", { name: /Official motion №/ }));
    const record = within(
      screen.getByRole("article", { name: "Motion before the group" }),
    );
    expect(record.getByText("5 of 6 members voted")).toBeVisible();
    await user.click(record.getByRole("link", { name: /Flat 6/ }));
    expect(await screen.findByText("Open motions")).toBeVisible();
    expect(screen.queryByText("Cast your vote")).toBeNull();
    await click("Back");
    expect(
      await screen.findByRole("link", { name: "View motion" }),
    ).toHaveAttribute("href", "/story/125");
    expect(screen.queryByText("View decision")).toBeNull();
  });

  it("clears the old poll without losing saves made while a vote is pending", async () => {
    const pending = deferred<MemberDecision | null>();
    const { result } = renderHook(
      () =>
        useCommunity(demoEdition(), {
          vote: () => pending.promise,
          publish: vi.fn(),
          record: vi
            .fn<CommunityService["record"]>()
            .mockResolvedValue(undefined),
        }),
      { wrapper: Wrapper },
    );
    act(() => result.current.signIn("Mina"));
    act(() => result.current.take(examples[1], "Nay"));
    act(() => {
      void result.current.vote(125, "Aye");
    });
    act(() => result.current.saveMotion(126));
    await act(async () => {
      pending.resolve(decision);
    });
    expect(result.current.me.saved).toEqual([126]);
    expect(result.current.me.takes[125]).toBeUndefined();
    expect(result.current.stories[1]).toMatchObject({
      status: "Passed",
      closes: "",
      publicYes: 0,
      publicNo: 0,
      decisionShareable: true,
    });
  });

  it("does not publish twice or apply a late response after leaving the draft", async () => {
    const pending = deferred<Story>();
    const publish = vi
      .fn<CommunityService["publish"]>()
      .mockReturnValue(pending.promise);
    const { result } = renderHook(
      () =>
        useCommunity(demoEdition(), {
          vote: vi.fn(),
          publish,
          record: vi.fn(),
        }),
      { wrapper: Wrapper },
    );
    const proposal = { ...startProposal("Make tea."), group: "Club" };
    act(() => result.current.signIn("Mina"));
    act(() => {
      void result.current.propose(proposal);
      void result.current.propose(proposal);
    });
    expect(result.current.publishStatus).toBe("pending");
    expect(publish).toHaveBeenCalledTimes(1);
    expect(publish.mock.calls[0][0]).toEqual({
      group: "Club",
      draft: "Make tea.",
      reason: "",
      source: "",
    });
    act(() => result.current.cancelPublish());
    expect(publish.mock.calls[0][1].aborted).toBe(true);
    await act(async () => {
      pending.resolve(
        openMotion(proposal, "Mina", 800, {
          groupId: "tea",
          members: ["Mina"],
        }),
      );
    });
    expect(result.current.publishStatus).toBe("idle");
    expect(result.current.stories).toHaveLength(examples.length);
    expect(result.current.me.following).not.toContain("tea");
  });
});

it("keeps citizen and council votes separate across changes of demo identity", async () => {
  const { result } = renderHook(() => useCommunity(demoEdition(true)), {
    wrapper: Wrapper,
  });
  const story = (id: number) => result.current.stories.find((s) => s.id === id);
  act(() => result.current.signIn("Nia"));
  await act(async () => {
    expect(await result.current.vote(133, "Aye")).toBe(false);
    expect(await result.current.vote(132, "Aye")).toBe(true);
  });
  expect(story(132)).toMatchObject({
    yes: 19837,
    no: 15092,
    status: "Open",
    vote: "Aye",
  });
  act(() => result.current.signOut());
  expect(story(132)?.vote).toBeUndefined();
  act(() => result.current.signIn("Finn"));
  expect(story(132)?.vote).toBeUndefined();
  await act(async () => {
    expect(await result.current.vote(133, "Nay")).toBe(true);
  });
  expect(story(133)).toMatchObject({
    yes: 7,
    no: 5,
    status: "Open",
    vote: "Nay",
  });
  act(() => result.current.signOut());
  act(() => result.current.signIn("Nia"));
  expect(story(133)?.vote).toBeUndefined();
  expect(story(132)?.vote).toBe("Aye");
  await act(async () => {
    expect(await result.current.vote(132, "Nay")).toBe(false);
  });
});

describe("ballot deadlines", () => {
  it("settles half-filled and tied ballots on time without adding votes or carrying over opinions", () => {
    vi.useFakeTimers();
    try {
      const data = demoEdition(true);
      const deadline = Date.now() + 1000;
      const tied = data.stories.find((s) => s.id === 125)!;
      const council = data.stories.find((s) => s.id === 133)!;
      tied.closesAt = council.closesAt = deadline;
      data.profiles.Nia.takes[tied.id] = "Aye";
      data.name = "Mina";
      const { result, unmount } = renderHook(() => useCommunity(data), {
        wrapper: Wrapper,
      });
      const find = (id: number) =>
        result.current.stories.find((s) => s.id === id);
      act(() => {
        vi.advanceTimersByTime(999);
      });
      expect(find(tied.id)?.status).toBe("Open");
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(find(tied.id)).toMatchObject({
        status: "Rejected",
        yes: 2,
        no: 2,
        publicYes: 0,
        publicNo: 0,
        ballots: tied.ballots,
        decisionShareable: false,
      });
      expect(find(council.id)).toMatchObject({
        status: "Passed",
        yes: 7,
        no: 4,
      });
      expect(result.current.profiles.Nia.takes[tied.id]).toBeUndefined();
      expect(find(132)?.status).toBe("Open");
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("withdraws the confirmation when a sleeping tab returns after the deadline", () => {
    vi.useFakeTimers();
    try {
      const data = demoEdition();
      data.name = "Mina";
      function Panel() {
        const community = useCommunity(data);
        return (
          <BallotPanel
            view="ballot"
            edition={{
              community,
              current: community.stories[1],
              nav: {
                openPage: vi.fn(),
                reveal: false,
                revealVote: vi.fn(),
                show: vi.fn(),
              },
              write: vi.fn(),
            }}
          />
        );
      }
      const { unmount } = render(<Panel />, { wrapper: Wrapper });
      expect(screen.getByRole("button", { name: "Vote aye" })).toBeEnabled();
      vi.setSystemTime(data.stories[1].closesAt!);
      act(() => {
        window.dispatchEvent(new Event("focus"));
      });
      expect(
        screen.queryByRole("button", { name: /Cast final vote/ }),
      ).toBeNull();
      expect(
        screen.getByRole("button", { name: "Read the result" }),
      ).toBeVisible();
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("leaves live results to the service after the local clock reaches a deadline", () => {
    vi.useFakeTimers();
    try {
      const { data, service, story } = ongoingVote();
      story.closesAt = Date.now() + 1000;
      const { result, unmount } = renderHook(
        () => useCommunity(data, service),
        { wrapper: Wrapper },
      );
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(result.current.stories[1]).toEqual(story);
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });
});
