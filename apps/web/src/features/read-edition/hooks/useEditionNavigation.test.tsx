import { setupI18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { act, render, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { EditionLocation, EditionNavigation } from "../model/navigation";
import { useEditionNavigation } from "./useEditionNavigation";

const i18n = setupI18n({ locale: "en", messages: { en: {} } });
const home: EditionLocation = { section: "Home", g: "" };

function mountNavigation(initial = home, canLink = () => true) {
  let entry = initial;
  let listener: ((location: EditionLocation) => void) | undefined;
  const navigation: EditionNavigation = {
    read: () => entry,
    write: vi.fn((next: EditionLocation) => {
      entry = next;
    }),
    listen: (restore) => {
      listener = restore;
      return () => {
        listener = undefined;
      };
    },
    href: () => "/extra",
    back: vi.fn(),
    go: vi.fn(),
  };
  const { result } = renderHook(
    () =>
      useEditionNavigation(
        navigation,
        vi.fn(),
        {
          hasDraft: false,
          hasTally: false,
          signedIn: true,
        },
        canLink,
      ),
    {
      wrapper: ({ children }) => (
        <I18nProvider i18n={i18n}>{children}</I18nProvider>
      ),
    },
  );
  function restore(location: EditionLocation) {
    act(() => {
      entry = location;
      listener?.(location);
    });
  }
  return { result, navigation, restore };
}

describe("reading history", () => {
  it("restores a local post only in the edition that created it", () => {
    const first = mountNavigation(home, () => false);
    act(() => first.result.current.openPage("post", 41));
    const visit = first.navigation.read() ?? home;
    expect(visit.localSession).toBeTruthy();
    act(() => first.result.current.show("search"));
    expect(first.navigation.read()?.localSession).toBe(visit.localSession);
    first.restore(home);
    first.restore(visit);
    expect(first.result.current.selected).toBe(41);

    const other = mountNavigation(visit, () => false);
    expect(other.result.current.page).toBeUndefined();
    act(() => other.result.current.openPage("post", 41));
    expect(other.navigation.read()?.localSession).not.toBe(visit.localSession);
    other.restore(visit);
    expect(other.result.current.selected).toBeUndefined();
  });

  it("keeps a published post shareable when a reply is local", () => {
    const { result, navigation } = mountNavigation();
    act(() =>
      result.current.openPage("post", 2, { replyId: 7, localReply: true }),
    );
    expect(navigation.read()?.localSession).toBeUndefined();
    expect(navigation.read()?.localReply).toBe(true);
  });

  it("keeps a filing in a local group out of shared links", async () => {
    const { result, navigation } = mountNavigation(home, () => false);
    const { getByRole } = render(<button id="proceeding-140">Motion</button>);
    act(() => result.current.jump(140, "new-group"));
    expect(navigation.read()?.localSession).toBeTruthy();
    await waitFor(() => expect(getByRole("button")).toHaveFocus());
  });

  it("dismisses a receipt over its own motion without adding another reading visit", () => {
    const story = { ...home, page: "story", id: 132 } as const;
    const { result, navigation, restore } = mountNavigation(story);
    act(() => result.current.show("ballot", 132));
    act(() => result.current.revealVote(132));
    act(() => result.current.openPage("story", 132));
    expect(navigation.write).toHaveBeenCalledTimes(1);
    expect(navigation.back).toHaveBeenCalledOnce();
    restore(story);
    expect(result.current.panel).toBeNull();
    expect(result.current.page).toBe("story");
  });

  it("navigates to a different motion selected from the next ballot", () => {
    const { result, navigation } = mountNavigation({
      ...home,
      page: "story",
      id: 132,
    });
    act(() => result.current.show("ballot", 133));
    act(() => result.current.revealVote(133));
    act(() => result.current.openPage("story", 133));
    expect(navigation.back).not.toHaveBeenCalled();
    expect(navigation.read()).toMatchObject({ page: "story", id: 133 });
    expect(result.current.panel).toBeNull();
  });

  it.each(["write", "writer"] as const)(
    "opens %s once on rapid repeated activation",
    (page) => {
      const { result, navigation } = mountNavigation();
      act(() => {
        result.current.openPage(page);
        result.current.openPage(page);
      });
      expect(navigation.write).toHaveBeenCalledTimes(1);
      expect(navigation.read()?.page).toBe(page);
    },
  );

  it.each([undefined, "votes", "government", "record"] as const)(
    "returns to the active %s section without writing history",
    (groupView) => {
      const { result, navigation } = mountNavigation({
        ...home,
        page: "group",
        id: "night-screen",
        groupView,
      });
      const { getByRole } = render(
        <button id={`group-${groupView ?? "feed"}`}>Active</button>,
      );
      act(() =>
        result.current.openPage("group", "night-screen", { groupView }),
      );
      expect(navigation.write).not.toHaveBeenCalled();
      expect(getByRole("button")).toHaveFocus();
    },
  );

  it("still opens a named office on the active government tab", () => {
    const { result, navigation } = mountNavigation({
      ...home,
      page: "group",
      id: "night-screen",
      groupView: "government",
    });
    act(() =>
      result.current.openPage("group", "night-screen", {
        groupView: "government",
        office: "chair",
      }),
    );
    expect(navigation.read()?.office).toBe("chair");
  });

  it("keeps each group search local to its directory visit", () => {
    const { result, restore, navigation } = mountNavigation();
    act(() => result.current.openPage("groups"));
    act(() => result.current.updateDirectoryQuery("flat"));
    const visit = navigation.read() ?? home;
    expect(JSON.stringify(visit)).not.toContain("flat");
    act(() => result.current.openPage("group", "flat-6"));
    act(() => result.current.openPage("groups"));
    expect(result.current.directoryQuery).toBe("");
    restore(visit);
    expect(result.current.page).toBe("groups");
    expect(result.current.directoryQuery).toBe("flat");
  });

  it("restores the reasons selection when Back reopens the editor from review", async () => {
    const { result, restore, navigation } = mountNavigation();
    act(() => result.current.openPage("write"));
    const editor = navigation.read() ?? home;
    const reasons = document.createElement("textarea");
    reasons.dataset.field = "case";
    reasons.value = "Avoid a queue.";
    reasons.setSelectionRange(2, 7, "backward");
    act(() => result.current.reviewProposal(reasons));
    expect(JSON.stringify(navigation.read())).not.toContain(reasons.value);
    restore(editor);
    const sheet = (key: number) => (
      <>
        <main id="reading" tabIndex={-1} />
        <div key={key} ref={result.current.focusDraft}>
          <textarea data-field="rule" defaultValue="Open the doors early." />
          <textarea data-field="case" defaultValue={reasons.value} />
        </div>
      </>
    );
    const { getByDisplayValue, rerender } = render(sheet(1));
    expect(getByDisplayValue(reasons.value)).toHaveFocus();
    // On a rapid Back the mobile drawer can replace the exiting dialog.
    rerender(sheet(2));
    // Page-level focus restoration runs on the next animation frame.
    await new Promise(requestAnimationFrame);
    const restored = getByDisplayValue(reasons.value);
    expect(restored).toHaveFocus();
    expect(restored).toMatchObject({
      selectionStart: 2,
      selectionEnd: 7,
      selectionDirection: "backward",
    });
  });

  it("does not apply an earlier selection when resuming an invalid draft", () => {
    const { result, restore } = mountNavigation();
    act(() => result.current.openPage("write"));
    const reasons = document.createElement("textarea");
    reasons.dataset.field = "case";
    act(() => result.current.reviewProposal(reasons));
    restore(home);
    act(() => result.current.resumeProposal());
    const { getByDisplayValue } = render(
      <div ref={result.current.focusDraft}>
        <textarea
          data-field="rule"
          data-limit="2"
          aria-invalid="true"
          defaultValue="ABC"
        />
        <textarea data-field="case" />
      </div>,
    );
    const rule = getByDisplayValue("ABC");
    expect(rule).toHaveFocus();
    expect(rule).toHaveProperty("selectionStart", 2);
  });

  it("returns the reading column when navigating back through sections and sidebar groups", () => {
    const { result, restore, navigation } = mountNavigation();
    const button = document.createElement("button");
    button.id = "index-Results";
    document.createElement("nav").append(button);
    act(() => result.current.front("Results", "", button));
    const section = navigation.read() ?? home;
    act(() => result.current.openPage("group", "night-screen"));
    restore(section);
    expect(result.current.entrance?.returning).toBe("reading");
    restore(home);
    expect(result.current.entrance?.returning).toBe("reading");
    restore(section);
    expect(result.current.entrance).toBeUndefined();
  });

  it("keeps each return origin when a group opens a nested article", () => {
    const { result, restore, navigation } = mountNavigation();
    const credit = document.createElement("a");
    credit.id = "group-132";
    const article = document.createElement("a");
    article.id = "post-20";
    act(() =>
      result.current.openPage("group", "night-screen", { origin: credit }),
    );
    const group = navigation.read() ?? home;
    act(() => result.current.openPage("post", 20, { origin: article }));
    restore(group);
    expect(result.current.entrance?.returning).toBe(article.id);
    restore(home);
    expect(result.current.entrance?.returning).toBe(credit.id);
  });

  it("measures the activating link without focus and skips entrances on history visits", () => {
    const { result, restore, navigation } = mountNavigation();
    const origin = document.createElement("a");
    const article = document.createElement("article");
    article.className = "motion-article";
    article.id = "m126";
    const source = document.createElement("div");
    source.className = "story-lead";
    source.dataset.preview = "motion";
    article.append(source);
    source.append(origin);
    document.body.append(article);
    origin.dataset.previewPart = "headline";
    origin.className = "headline";
    origin.style.fontSize = "24px";
    const measure = vi
      .spyOn(origin, "getBoundingClientRect")
      .mockReturnValue(new DOMRect(10, 240, 640, 72));
    act(() => result.current.openPage("story", 126, { origin }));
    expect(result.current.entrance).toEqual({
      page: "story",
      origin: { key: 0, id: "m126" },
      headline: { left: 10, top: 240, height: 72, width: 640, fontSize: 24 },
    });
    expect(measure).toHaveBeenCalledOnce();
    const story = navigation.read() ?? home;
    expect(story).not.toHaveProperty("entrance");
    act(() => result.current.front("Results"));
    act(() => restore(story));
    expect(result.current.page).toBe("story");
    expect(result.current.entrance).toBeUndefined();
    article.remove();
  });
});

describe("edition ballot requests", () => {
  it.each([
    ["Next ballot", true, "Next ballot"],
    ["Next ballot", false, "For you"],
    ["Open ballot", true, "Motion"],
  ] as const)(
    "closes a %s receipt (more votes due = %s) and focuses %s",
    async (origin, moreDue, destination) => {
      const group: EditionLocation = {
        ...home,
        page: "group",
        id: "night-screen",
      };
      const { result, restore } = mountNavigation(group);
      const page = render(
        <>
          <button key="first" id="group-next-ballot">
            Next ballot
          </button>
          <button id="open-ballot-37">Open ballot</button>
        </>,
      );
      page.getByText(origin).focus();
      act(() => result.current.show("ballot", 37));
      act(() => result.current.revealVote(37));
      page.rerender(
        <>
          {moreDue && (
            <button key="next" id="group-next-ballot">
              Next ballot
            </button>
          )}
          <a id="group-feed" href="/group/night-screen">
            For you
          </a>
          <a id="proceeding-37" href="/story/37">
            Motion
          </a>
        </>,
      );
      vi.mocked(window.scrollTo).mockClear();
      act(() => result.current.close());
      restore(group);
      await waitFor(() => expect(page.getByText(destination)).toHaveFocus());
      expect(window.scrollTo).not.toHaveBeenCalled();
    },
  );

  it("only requests a ballot when the login action names a motion", () => {
    const { result, restore } = mountNavigation({
      ...home,
      page: "story",
      id: 45,
    });
    act(() => result.current.show("login"));
    expect(result.current.selected).toBe(45);
    expect(result.current.requestedBallot).toBeUndefined();

    act(() => result.current.show("login", 45));
    expect(result.current.requestedBallot).toBe(45);
    act(() => result.current.show("signup"));
    expect(result.current.requestedBallot).toBe(45);
    act(() => result.current.show("login"));
    expect(result.current.requestedBallot).toBe(45);

    act(() => result.current.show("login", 45));
    restore(home);
    expect(result.current.panel).toBeNull();
    expect(result.current.requestedBallot).toBeUndefined();
    expect(result.current.selected).toBeUndefined();
  });

  it("delivers feedback once the dialog history entry has closed", () => {
    const { result, restore } = mountNavigation();
    act(() => result.current.show("signup"));
    act(() =>
      result.current.closeThen(() =>
        result.current.say("Welcome, Joan.", "welcome"),
      ),
    );
    expect(result.current.notice).toBeUndefined();
    restore(home);
    expect(result.current.notice?.message).toBe("Welcome, Joan.");
    restore(home);
    expect(result.current.notice).toBeUndefined();
  });

  it("clears the request immediately while waiting for Back to close the panel", () => {
    const { result, navigation, restore } = mountNavigation();
    expect(result.current.selected).toBeUndefined();
    act(() => result.current.show("login", 37));
    act(() => result.current.close());
    expect(navigation.back).toHaveBeenCalledOnce();
    expect(result.current.requestedBallot).toBeUndefined();
    restore(home);
    expect(result.current.panel).toBeNull();
  });

  it("keeps one history entry and returns focus to the replacement vote button", async () => {
    const trigger = render(<button id="vote-37">Break the tie</button>);
    trigger.getByRole("button").focus();
    const { result, navigation, restore } = mountNavigation();
    act(() => result.current.show("login", 37));
    expect(result.current.selected).toBe(37);
    expect(result.current.requestedBallot).toBe(37);
    trigger.rerender(
      <button key="member" id="vote-37">
        Vote
      </button>,
    );
    act(() => result.current.show("ballot", 37));
    expect(result.current.requestedBallot).toBeUndefined();
    expect(result.current.panel).toBe("ballot");
    expect(navigation.write).toHaveBeenCalledOnce();
    expect(navigation.read()?.id).toBeUndefined();
    act(() => result.current.close());
    restore(home);
    expect(result.current.panel).toBeNull();
    await waitFor(() => expect(trigger.getByRole("button")).toHaveFocus());
  });
});
