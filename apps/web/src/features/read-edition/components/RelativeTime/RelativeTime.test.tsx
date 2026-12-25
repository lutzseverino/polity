import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { nextPost } from "../../model/posts";
import { demoEdition } from "../../model/demoEdition";
import { openMotion, startProposal } from "../../model/proposal";
import { BallotDeadline } from "../BallotDeadline";
import { RelativeTime } from "../RelativeTime";

const i18n = setupI18n({ locale: "en", messages: { en: {} } });

afterEach(() => {
  vi.useRealTimers();
});

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

it("advances posts and motions at their own minute boundaries with one timer", () => {
  vi.useFakeTimers();
  const post = nextPost("guest", { title: "", body: "Tea?" }, "", 1)!;
  advance(17_000);
  const motion = openMotion(
    { ...startProposal("Tea at four"), group: "Club" },
    "Lou",
    1,
    { groupId: "club", members: ["Lou"] },
  );
  const { unmount } = render(
    <I18nProvider i18n={i18n}>
      <RelativeTime createdAt={post.createdAt} />
      <RelativeTime createdAt={motion.createdAt} />
    </I18nProvider>,
  );
  const [first, second] = screen.getAllByText("Just now");
  expect(vi.getTimerCount()).toBe(1);
  advance(43_000);
  expect(first).toHaveTextContent("1m ago");
  expect(second).toHaveTextContent("Just now");
  advance(11 * 60_000);
  expect(first).toHaveTextContent("12m ago");
  expect(second).toHaveTextContent("11m ago");
  advance(17_000);
  expect(second).toHaveTextContent("12m ago");
  expect(vi.getTimerCount()).toBe(1);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it("starts demo stories, posts and replies at the edition's initial ages", () => {
  vi.useFakeTimers();
  advance(90_000);
  const { stories, posts } = demoEdition();
  const { unmount } = render(
    <I18nProvider i18n={i18n}>
      <RelativeTime createdAt={stories[1].createdAt} />
      <RelativeTime createdAt={stories[0].replies[0].createdAt} />
      <RelativeTime createdAt={posts[0].createdAt} />
      <RelativeTime createdAt={posts[0].replies[0].createdAt} />
      <RelativeTime createdAt={stories[4].createdAt} />
    </I18nProvider>,
  );
  const story = screen.getByText("42m ago");
  const reply = screen.getByText("2m ago");
  const post = screen.getByText("6m ago");
  const response = screen.getByText("3m ago");
  expect(screen.getByText("Yesterday")).toBeVisible();
  expect(story).toHaveAttribute(
    "datetime",
    new Date(stories[1].createdAt).toISOString(),
  );
  advance(18 * 60_000);
  expect(story).toHaveTextContent("1h ago");
  expect(reply).toHaveTextContent("20m ago");
  expect(post).toHaveTextContent("24m ago");
  expect(response).toHaveTextContent("21m ago");
  unmount();
});

it("shares the clock with future deadlines and counts down to the exact minute", () => {
  vi.useFakeTimers();
  const now = Date.now();
  const motion = { closesAt: now + 60 * 60_000 + 550 };
  const { unmount } = render(
    <I18nProvider i18n={i18n}>
      <RelativeTime createdAt={now} />
      <BallotDeadline motion={motion} />
    </I18nProvider>,
  );
  expect(vi.getTimerCount()).toBe(1);
  advance(550);
  expect(screen.getByText("1h left")).toBeVisible();
  advance(60_000);
  expect(screen.getByText("59m left")).toBeVisible();
  advance(59 * 60_000);
  expect(screen.getByText("Deadline reached")).toBeVisible();
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
