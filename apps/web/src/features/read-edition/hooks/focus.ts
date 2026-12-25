import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
} from "react";
import { replyTargets } from "./replyTargets";
import type { ProposalField } from "../model/proposal";
import type { Dialog, EditionLocation } from "../model/navigation";

// A motion can appear in the feed and in multiple quotes. Remember the
// specific link without retaining any detached element.
export function rememberOrigin(fallback: string, origin?: HTMLElement) {
  // Pointer activation need not move focus to the clicked link or button.
  const el = origin ?? document.activeElement;
  const scroll = window.scrollY;
  if (el instanceof HTMLAnchorElement && !el.id) {
    const links = Array.from(document.links).filter(
      (link) => link.href === el.href,
    );
    return { scroll, href: el.href, index: links.indexOf(el) };
  }
  return {
    scroll,
    id:
      el instanceof HTMLElement && el.matches("button[id],a[id]")
        ? el.id
        : fallback,
  };
}

function focusOrigin(origin: ReturnType<typeof rememberOrigin>) {
  const target =
    origin.href !== undefined
      ? Array.from(document.links).filter((link) => link.href === origin.href)[
          origin.index
        ]
      : document.getElementById(origin.id);
  if (!target || getComputedStyle(target).display === "none") return false;
  target.focus({ preventScroll: true });
  if (document.activeElement !== target) return false;
  // The link's hit area includes its summary. The headline can be above
  // the fold while the paragraph the reader opened is still in view.
  const bounds = (
    target.closest(".group-preview") ?? target
  ).getBoundingClientRect();
  if (bounds.bottom <= 0 || bounds.top >= window.innerHeight)
    target.scrollIntoView({ block: "nearest" });
  return true;
}

// A short member screen can be all banner and ballot. A section change
// should show at least the opening of the destination under its tab.
export function focusGroupSection(view: EditionLocation["groupView"]) {
  const tabs = document.getElementById("group-sections");
  const start = document.getElementById("group-section-start");
  if (tabs && start) {
    const pinned = parseFloat(getComputedStyle(tabs).top) || 0;
    const distance = start.getBoundingClientRect().top - pinned;
    const bottom =
      document.querySelector(".phone-nav")?.getBoundingClientRect().top ||
      window.innerHeight;
    const available = bottom - tabs.getBoundingClientRect().bottom;
    // Give a single-screen government map enough room for every branch.
    const map =
      view === "government" ? document.getElementById("power-map") : null;
    const opening = map
      ? Math.min(
          map.getBoundingClientRect().bottom -
            tabs.getBoundingClientRect().bottom,
          bottom - pinned,
        )
      : Math.min(320, (bottom - pinned) / 2);
    if (distance < 0 || available < opening) window.scrollBy(0, distance);
  }
  document
    .getElementById("group-" + (view ?? "feed"))
    ?.focus({ preventScroll: true });
}

export function focusSearchOpener() {
  const opener = document.querySelector<HTMLElement>("[data-search-opener]");
  (opener ?? document.getElementById("home"))?.focus();
}

export function focusPanel(content: HTMLElement | null) {
  const popup = content?.closest<HTMLElement>('[role="dialog"]');
  if (!popup) return;
  const target =
    popup.querySelector<HTMLElement>("[data-first]") ??
    popup.querySelector<HTMLElement>('[data-slot="dialog-title"]');
  if (target === document.activeElement) return;
  const scroller = popup.querySelector('[data-slot="drawer-content"]') ?? popup;
  scroller.scrollTop = 0;
  if (target) {
    target.tabIndex = target.tagName === "H2" ? -1 : 0;
    target.focus({ preventScroll: true });
  }
}

type DraftTarget = {
  field: ProposalField;
  entry?: number;
  selection?: Parameters<HTMLTextAreaElement["setSelectionRange"]>;
};

// React mounts controlled textareas with the caret at zero. Run once on
// entry so clicking back into the text still honors the selected position.
export function focusEditor(
  field: HTMLTextAreaElement | null,
  selection?: DraftTarget["selection"],
) {
  if (!field) return;
  const limit = Number(field.dataset.limit);
  const position =
    field.getAttribute("aria-invalid") === "true" && limit > 0
      ? Array.from(field.value).slice(0, limit).join("").length
      : field.value.length;
  field.focus({ preventScroll: true });
  if (selection) field.setSelectionRange(...selection);
  else field.setSelectionRange(position, position);
  field.scrollIntoView?.({ block: "nearest" });
}

function focusOffice(office: string) {
  const role = document.getElementById(`office-${office}`);
  if (!role?.matches(".public-register :is(h4, dt)")) return false;
  role.focus({ preventScroll: true });
  // On a direct link the condensed type can still be loading. Its metrics
  // change the height of every office above this one.
  if (document.fonts?.status === "loading") {
    void document.fonts.ready.then(() => {
      if (document.activeElement === role) positionOffice(role);
    });
  } else positionOffice(role);
  return true;
}

function positionOffice(role: HTMLElement) {
  const heading = role.closest(".branch")?.querySelector("h3");
  const file = role.closest(".seat-file");
  if (!heading || !file) {
    role.scrollIntoView({ block: "center" });
    return;
  }
  // Align first so a sticky file from further down the roll is measured
  // in its natural position. Native scrolling clears the masthead and tabs.
  heading.scrollIntoView({ block: "start" });
  const page = getComputedStyle(document.documentElement);
  const bottom =
    window.innerHeight - (parseFloat(page.scrollPaddingBottom) || 0);
  const fileBottom = file.getBoundingClientRect().bottom;
  if (fileBottom <= bottom) return;

  // Desktop reserves a row for the map link. Give it up before losing
  // the council name and election details on shorter screens.
  const toolbar = role
    .closest(".edition-group")
    ?.querySelector(".group-sections");
  const map = role.closest(".public-register")?.querySelector(".back-to-map");
  if (toolbar && map) {
    const tabsBottom = toolbar.getBoundingClientRect().bottom;
    const shift = map.getBoundingClientRect().bottom - tabsBottom;
    if (
      fileBottom - shift <= bottom &&
      heading.getBoundingClientRect().top - shift >= tabsBottom
    ) {
      window.scrollBy(0, shift);
      return;
    }
  }

  // If the election notice won't fit, keep the roll and its remit together
  // with the file when possible. A long phone roll needs the file itself.
  const roll = file.closest(".council-floor");
  const available = bottom - heading.getBoundingClientRect().top;
  const selected = roll?.querySelector<HTMLElement>(
    '.council-seat[aria-pressed="true"]',
  );
  // On phones the file is inserted immediately below the selected row.
  // Reserve its measured height, including wrapped names and office titles.
  const row =
    getComputedStyle(file).position === "static" ? selected : undefined;
  const target = [roll, row].find(
    (part) =>
      part && fileBottom - part.getBoundingClientRect().top <= available,
  );
  (target ?? file).scrollIntoView({ block: "start" });
}

// Reply counts lead to the thread. An empty thread invites the first reply.
export function focusDiscussion(kind: "motion" | "post") {
  focusAnchor(
    document.querySelector("#reading .story-reply")
      ? "discussion-heading"
      : replyTargets[kind].composer,
  );
}

export function focusReplyComposer(kind: "post" | "motion") {
  const field = document.getElementById(replyTargets[kind].composer);
  field?.focus({ preventScroll: true });
  requestAnimationFrame(() => field?.scrollIntoView?.({ block: "center" }));
}

export function focusReply(id: number) {
  const item = document.querySelector<HTMLElement>(`[data-comment="${id}"]`);
  const target =
    item?.querySelector<HTMLElement>("[data-reply-id], textarea") ??
    document.getElementById("unavailable-reply") ??
    document.getElementById("discussion-heading") ??
    readingTarget();
  target?.focus({ preventScroll: true });
  if (target && document.fonts?.status === "loading") {
    void document.fonts.ready.then(() => {
      if (document.activeElement === target) positionReply(target, item);
    });
  } else if (target) positionReply(target, item);
}

function positionReply(target: HTMLElement, item: HTMLElement | null) {
  // Show the heading and composer together with the linked comment whenever
  // they fit between the sticky reading controls and the phone navigation.
  const thread = item?.closest(".story-discussion");
  const heading = document.getElementById("discussion-heading");
  const nav = document.querySelector(".story-nav");
  const pinned = nav ? parseFloat(getComputedStyle(nav).top) || 0 : 0;
  const toolbar = (nav?.getBoundingClientRect().height ?? 0) + pinned;
  const bar = document.querySelector(".phone-nav")?.getBoundingClientRect();
  const bottom = (bar?.height ? bar.top : window.innerHeight) - 8;
  const available = bottom - toolbar;
  if (
    thread &&
    heading &&
    thread.getBoundingClientRect().height + 32 <= available
  ) {
    heading.scrollIntoView?.({ block: "start" });
  } else if (item && item.getBoundingClientRect().height <= available) {
    item.scrollIntoView?.({ block: "center" });
  } else {
    target.scrollIntoView?.({ block: "start" });
    return;
  }
  // Scroll margins and the pinned header can shift even a short thread.
  // Keep the entire linked row, including its Reply action, above the bar.
  const row = item?.getBoundingClientRect();
  if (row && row.bottom > bottom && row.height <= available)
    window.scrollBy(0, row.bottom - bottom);
}

export type ReadingPosition =
  ReturnType<typeof rememberOrigin> | { anchor: string };

export function usePageFocus(
  {
    page,
    id: pageId,
    replyId,
    office,
    postView,
    mapTarget,
    readingEntry,
  }: EditionLocation,
  panel: Dialog | null,
  officeVisit?: number,
  position?: ReadingPosition,
) {
  const editTarget = useRef<DraftTarget | null>(null);
  function rememberDraft(field: HTMLTextAreaElement | null) {
    const name = field?.dataset.field;
    editTarget.current =
      field && (name === "rule" || name === "case")
        ? {
            entry: readingEntry,
            field: name,
            selection: [
              field.selectionStart,
              field.selectionEnd,
              field.selectionDirection,
            ],
          }
        : null;
  }
  // A quick Back can reopen a closing dialog before the mobile drawer mounts.
  // Both mounts need the same target, but only for this visit to the editor.
  const activeTarget = useRef<DraftTarget | null>(null);
  useLayoutEffect(() => {
    if (page !== "write" || panel) activeTarget.current = null;
  }, [page, panel]);
  const focusDraft = useCallback(
    (sheet: HTMLDivElement | null) => {
      if (!sheet) return;
      const request = editTarget.current ?? activeTarget.current;
      editTarget.current = null;
      const target =
        page === "write" &&
        (!request?.selection || request.entry === readingEntry)
          ? request
          : null;
      activeTarget.current = target;
      const field =
        sheet.querySelector<HTMLTextAreaElement>(
          target
            ? `textarea[data-field="${target.field}"]`
            : 'textarea[aria-invalid="true"]',
        ) ?? sheet.querySelector<HTMLTextAreaElement>("textarea");
      focusEditor(field, target?.selection);
    },
    [page, readingEntry],
  );
  // Restore before the motion hook measures the destination. Waiting for
  // a frame would paint the feed at the detail page's scroll offset.
  useLayoutEffect(() => {
    if (!position) return;
    if ("anchor" in position) {
      focusAnchor(position.anchor);
      return;
    }
    window.scrollTo(0, position.scroll);
    // Focus after the route commits so a replaced link cannot drop focus
    // back to the document body.
    const frame = requestAnimationFrame(() => {
      if (!focusOrigin(position)) document.getElementById("reading")?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [position]);
  const focusPage = useEffectEvent(() => {
    if (position) return;
    if (!page || panel || page === "writer" || page === "write") return;
    if (page === "group" && office && focusOffice(office)) return;
    if (page === "group" && mapTarget) {
      const heading = document.querySelector<HTMLElement>(
        "#government-detail h3",
      );
      if (!heading) {
        focusGroupSection("government");
        return;
      }
      heading.focus({ preventScroll: true });
      // On a fresh link the banner can still change height as fonts load.
      // Keep the map link below the sticky tabs, even on a short phone.
      const align = () => {
        if (document.activeElement !== heading) return;
        const start = document.getElementById("group-section-start");
        const tabs = document.getElementById("group-sections");
        if (!start || !tabs) return;
        const pinned = parseFloat(getComputedStyle(tabs).top) || 0;
        const distance = start.getBoundingClientRect().top - pinned;
        if (distance) window.scrollBy(0, distance);
      };
      if (document.fonts?.status === "loading")
        void document.fonts.ready.then(align);
      else align();
      return;
    }
    if (page === "post" && postView) {
      if (postView === "replies") focusDiscussion("post");
      else focusAnchor(replyTargets.post.composer);
      return;
    }
    if ((page === "reply" || page === "post") && replyId !== undefined) {
      focusReply(replyId);
      return;
    }
    if (page === "reply") {
      focusDiscussion("motion");
      return;
    }
    window.scrollTo(0, 0);
    readingTarget()?.focus({ preventScroll: true });
  });
  useEffect(
    () => focusPage(),
    [page, pageId, replyId, office, officeVisit, postView, mapTarget],
  );
  return {
    focusDraft,
    rememberDraft,
    requestEdit: (field: ProposalField) => {
      editTarget.current = { field };
    },
  };
}

function readingTarget() {
  return document.getElementById("reading") ?? document.getElementById("home");
}

export function focusReading() {
  requestAnimationFrame(() => readingTarget()?.focus({ preventScroll: true }));
}

export function focusDialogOpener({
  panel,
  opener,
  id,
  revealedStory,
}: {
  panel: Dialog;
  opener?: HTMLElement;
  id?: number;
  revealedStory?: number;
}) {
  return requestAnimationFrame(() => {
    // A login or a vote can replace the opener. Keep its successor visible
    // even when a shorter election strip moves it above the old scroll offset.
    const motionId = revealedStory ?? id;
    const action =
      motionId === undefined
        ? null
        : (document.getElementById(`vote-${motionId}`) ??
          document.getElementById(`decision-${motionId}`) ??
          document.getElementById(`proceeding-${motionId}`));
    const control = opener?.isConnected
      ? opener
      : opener?.id
        ? document.getElementById(opener.id)
        : null;
    // The group banner advances to the next ballot, then gives way to the
    // section links. Only inline ballots should follow the motion down the feed.
    const banner =
      opener?.id === "group-next-ballot"
        ? (control ??
          document.querySelector<HTMLElement>(
            '#group-sections [aria-current="page"]',
          ) ??
          document.getElementById("group-feed"))
        : null;
    const motion =
      motionId === undefined ? null : document.getElementById(`m${motionId}`);
    const profile =
      panel === "signup" || panel === "login"
        ? document.getElementById("edition-profile")
        : null;
    const target =
      banner ??
      (revealedStory !== undefined ? action : control) ??
      action ??
      motion ??
      profile ??
      readingTarget();
    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ block: "nearest" });
  });
}

export function focusAfterUnsave(kind: "post" | "motion", id: number) {
  const feed = document.getElementById("reading");
  if (!feed) return;
  // Removing a row interleaves the remaining motions and posts anew. Keep
  // the original neighbour, even if a different entry takes the old index.
  const links = Array.from(
    feed.querySelectorAll<HTMLElement>(
      ":scope > .motion-article .headline, :scope > .dispatch .post-excerpt",
    ),
  );
  const anchor = `${kind === "motion" ? "headline" : "post"}-${id}`;
  const index = links.findIndex((link) => link.id === anchor);
  const next = links[index + 1];
  const previous = links[index - 1];
  requestAnimationFrame(() => {
    if (!feed.isConnected) return;
    const target =
      [next, previous].find((link) => link?.isConnected) ??
      feed.querySelector<HTMLElement>(".empty button") ??
      feed;
    target.focus({ preventScroll: true });
    target.scrollIntoView?.({ block: "nearest" });
  });
}

export function focusFeed() {
  requestAnimationFrame(() => {
    const target = document.querySelector<HTMLElement>(
      "#reading .following-posts :is(a,button), #reading article, #reading .empty button",
    );
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest" });
  });
}

export function focusAnchor(id: string) {
  const target = document.getElementById(id) ?? readingTarget();
  target?.focus({ preventScroll: true });
  if (target?.hasAttribute("data-reply-id")) {
    positionReply(target, target.closest("[data-comment]"));
    return;
  }
  // Filing focuses the new headline but starts the view at its section
  // so sticky tabs don't cut through the heading or Write a post.
  const heading = target
    ?.closest('[aria-labelledby="group-open"]')
    ?.querySelector<HTMLElement>("#group-open");
  (heading ?? target)?.scrollIntoView({ block: "start" });
}
