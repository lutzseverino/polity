import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { GroupPage } from "../components/GroupPage";
import { EditionDialog } from "../components/EditionDialog";
import { demoEdition } from "../model/demoEdition";
import type { CommunityService } from "../model/community";
import type { EditionNavigation } from "../model/navigation";
import { startProposal } from "../model/proposal";
import { useCommunity } from "./useCommunity";
import { useProposal } from "./useProposal";
import { useEdition } from "./useEdition";

const i18n = setupI18n({ locale: "en", messages: { en: {} } });

function Wrapper({ children }: { children: ReactNode }) {
  return <I18nProvider i18n={i18n}>{children}</I18nProvider>;
}

it.each([
  { council: true, change: true },
  { council: false, change: true },
  { council: true, change: false },
  { council: false, change: false },
])(
  "preserves work when switching voters (petition $council, confirm $change)",
  async ({ council, change }) => {
    const data = { ...demoEdition(true), name: "Nia" };
    const group = "Night Screen Society";
    const navigation: EditionNavigation = {
      read: () => ({
        section: "Home",
        g: "",
        page: "group",
        id: "night-screen",
        groupView: "government",
        mapTarget: "screening-council",
      }),
      href: () => "/extra",
      write: vi.fn(),
      listen: () => () => {},
      back: vi.fn(),
      go: vi.fn(),
    };
    const { result } = renderHook(() => useEdition(navigation, data), {
      wrapper: Wrapper,
    });
    const draft = "Show an extra matinee.";
    const reason = "The last one sold out.";
    act(() => {
      result.current.revise({ type: "start", group, draft, council });
      result.current.revise({ type: "edit", changes: { reason } });
      result.current.revise({ type: "tally", count: [3, 2] });
    });
    const user = userEvent.setup();
    const page = render(
      <I18nProvider i18n={i18n}>
        <GroupPage edition={result.current} />
      </I18nProvider>,
    );
    expect(
      screen.getByRole("button", {
        name: council ? "Continue petition" : "Continue draft",
      }),
    ).toBeVisible();
    await user.click(
      screen.getByRole("button", {
        name: council ? "Switch to citizen vote…" : "Switch to petition…",
      }),
    );
    page.unmount();
    expect(result.current.nav.panel).toBe("replace");
    expect(result.current.council).toBe(council);
    render(
      <I18nProvider i18n={i18n}>
        <EditionDialog edition={result.current} view="replace" />
      </I18nProvider>,
    );
    await user.click(
      screen.getByRole("button", {
        name: !change
          ? "Keep editing my draft"
          : council
            ? "Use draft for citizen vote"
            : "Use draft for petition",
      }),
    );
    expect(result.current).toMatchObject({
      draft,
      reason,
      count: [3, 2],
      council: change ? !council : council,
    });
    expect(result.current.nav.editor).toBe("write");
  },
);

it("resets publishing only on the first change after a filing attempt", async () => {
  const data = { ...demoEdition(true), name: "Nia" };
  const publish = vi
    .fn<CommunityService["publish"]>()
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(null)
    .mockImplementationOnce(
      (_, signal) =>
        new Promise((resolve) => {
          signal.addEventListener("abort", () => resolve(null));
        }),
    );
  const service = { publish, vote: vi.fn(), record: vi.fn() };
  const { result: community } = renderHook(() => useCommunity(data, service), {
    wrapper: Wrapper,
  });
  const cancelPublish = vi.fn(community.current.cancelPublish);
  const nav = {
    page: "publish" as const,
    panel: null,
    groupOrigin: undefined,
    show: vi.fn(),
    jump: vi.fn(),
    say: vi.fn(),
    resumeProposal: vi.fn(),
  };
  const { result, rerender } = renderHook(
    (draft: string) =>
      useProposal(
        startProposal(draft, "", "Night Screen Society"),
        vi.fn(),
        nav,
        { ...community.current, cancelPublish },
        data.stories[0],
      ),
    {
      initialProps: "Show",
      wrapper: Wrapper,
    },
  );
  rerender("Show a matinee.");
  expect(cancelPublish).not.toHaveBeenCalled();
  await act(() => result.current.publish());
  expect(community.current.publishStatus).toBe("error");
  rerender("Show two matinees.");
  expect(community.current.publishStatus).toBe("idle");
  rerender("Show three matinees.");
  expect(cancelPublish).toHaveBeenCalledOnce();

  await act(() => result.current.publish());
  expect(community.current.publishStatus).toBe("rejected");
  rerender("Show four matinees.");
  expect(community.current.publishStatus).toBe("idle");

  act(() => {
    void result.current.publish();
  });
  expect(community.current.publishStatus).toBe("pending");
  rerender("Show five matinees.");
  expect(publish.mock.calls[2][1].aborted).toBe(true);
  expect(community.current.publishStatus).toBe("idle");
});
