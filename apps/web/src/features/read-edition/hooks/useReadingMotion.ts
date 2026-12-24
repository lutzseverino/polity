import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import type { RefObject } from "react";

import {
  groupSurroundings,
  previewText,
  type ReadingEntry,
  takeColumns,
  type TextPosition,
} from "./readingTransition";

export type { ReadingEntry } from "./readingTransition";

gsap.registerPlugin(useGSAP);

// The page-focus effect scrolls to the top after layout. Measure the end
// in document space and the start in the reader's previous viewport.
function moveText(
  timeline: gsap.core.Timeline,
  text: HTMLElement,
  start: TextPosition,
  titleBottom?: number,
) {
  const end = text.getBoundingClientRect();
  const top =
    titleBottom === undefined
      ? start.top
      : Math.max(start.top, titleBottom + 8);
  const x = start.left - end.left - window.scrollX;
  const y = top - end.top - window.scrollY;
  timeline.fromTo(
    text,
    { x, y },
    {
      x: 0,
      y: 0,
      duration: 0.32,
      ease: "expo.inOut",
    },
    0.035,
  );
  // Reveal any extra lines once the surrounding column has cleared.
  const hidden = end.height - start.height;
  if (hidden > 4 && text.matches("p"))
    timeline.fromTo(
      text,
      { clipPath: `inset(-0.2em -0.2em ${hidden}px)` },
      { clipPath: "inset(-0.2em -0.2em 0px)", duration: 0.28 },
      0.18,
    );
  return top + end.height;
}

// Keep the stock's CSS skew intact. Its sticker, copy and quoted motion
// share one transform, anchored to the top edge of the paper.
function moveSheet(
  timeline: gsap.core.Timeline,
  sheet: HTMLElement,
  start: TextPosition,
  returning: boolean,
  anchor = sheet,
) {
  const end = anchor.getBoundingClientRect();
  if (!end.width) return;
  timeline.from(
    sheet,
    {
      x: start.left - end.left - (returning ? 0 : window.scrollX),
      y: start.top - end.top - (returning ? 0 : window.scrollY),
      duration: 0.35,
      ease: "power3.inOut",
    },
    0,
  );
  printInk(timeline, anchor);
}

// A single pass of fresh ink on the way into a story.
function printInk(timeline: gsap.core.Timeline, text: HTMLElement) {
  const strike = 0.22;
  timeline
    .fromTo(
      text,
      { "--ink-pass": "-15%" },
      { "--ink-pass": "104%", duration: strike, ease: "power2.out" },
      0,
    )
    .to(
      text,
      { "--ink-pass": "220%", duration: strike, ease: "power2.inOut" },
      strike + 0.045,
    );
}

function typeset(page: HTMLElement, entry: ReadingEntry) {
  const timeline = gsap.timeline();
  const title = page.querySelector<HTMLElement>('[data-print="headline"]');
  const sheet = page.querySelector<HTMLElement>(".correspondence");
  if (entry.sheet && sheet) {
    moveSheet(timeline, sheet, entry.sheet, false);
  } else if (title) {
    let titleBottom: number | undefined;
    if (entry.headline) titleBottom = moveText(timeline, title, entry.headline);
    else timeline.from(title, { y: 14, duration: 0.39, ease: "power3.out" });
    printInk(timeline, title);
    // Only copy already present in the feed travels with the headline.
    const lead = page.querySelector<HTMLElement>('p[data-print="lead"]');
    if (entry.excerpt && lead)
      moveText(timeline, lead, entry.excerpt, titleBottom);
  }
  if (entry.page === "decision") {
    const decision = page.querySelector<HTMLElement>('[data-print="sheet"]');
    const rule = decision?.querySelector<HTMLElement>("#decision-heading");
    const stamp = page.querySelector('[data-print="verdict"]');
    if (decision && entry.headline && rule)
      moveSheet(timeline, decision, entry.headline, false, rule);
    else if (decision)
      timeline.from(
        decision,
        { y: 24, opacity: 0.45, duration: 0.36, ease: "power3.out" },
        0,
      );
    if (stamp)
      timeline.from(
        stamp,
        { scale: 1.2, opacity: 0, ease: "power3.in", duration: 0.16 },
        0.18,
      );
  }
  return timeline;
}

// Scroll and focus are restored by usePageFocus. Move the live link in
// viewport coordinates, without transforming its scroll container.
function returnText(item: HTMLElement, entry: ReadingEntry) {
  const start = entry.headline ?? entry.sheet;
  if (!start) return;
  const preview = previewText(item);
  if (!preview) return;
  const target = entry.headline ? preview.headline : preview.sheet;
  if (!target) return;
  const end = target.getBoundingClientRect();
  if (!end.width || end.bottom <= 0 || end.top >= window.innerHeight) return;
  const timeline = gsap.timeline();
  if (entry.sheet) {
    moveSheet(timeline, target, entry.sheet, true);
    return timeline;
  }
  // The detail starts between the two feed columns. Let the title and
  // summary cross that boundary together at their final reading size.
  timeline.fromTo(
    preview.source,
    { x: start.left - end.left, y: start.top - end.top },
    { x: 0, y: 0, duration: 0.32, ease: "power3.inOut" },
    0,
  );
  printInk(timeline, target);
  return timeline;
}

function returnRow(item: HTMLElement, entry: ReadingEntry) {
  const row =
    item.closest(
      ".motion-article, .backchat-post, .proceeding, .recorded-decision",
    ) ?? item;
  const journey = returnText(item, entry);
  if (journey) {
    item.dataset.returning = "text";
    return journey;
  }
  // With the original title scrolled away, bring the whole row back instead.
  if (
    item.id === "reading" ||
    row !== item ||
    item.matches(".motion-article, .backchat-post")
  )
    item.dataset.returning = "";
  const timeline = gsap
    .timeline()
    .fromTo(
      row,
      { y: -36, opacity: 0.25 },
      { y: 0, opacity: 1, duration: 0.3, ease: "power3.out" },
    );
  return timeline;
}

// Only deliberate opens and their matching history entry animate.
export function useReadingMotion(
  scope: RefObject<HTMLElement | null>,
  entry?: ReadingEntry,
) {
  useGSAP(
    () => {
      if (
        !entry ||
        (!entry.returning &&
          !["story", "post", "decision", "group"].includes(entry.page)) ||
        !window.matchMedia
      )
        return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
      const main = entry.returning
        ? document.getElementById(entry.returning)
        : scope.current?.querySelector<HTMLElement>("[data-print-page]");
      if (!main || reduce.matches) return;
      const exit = takeColumns(entry);
      const timeline = entry.returning
        ? returnRow(main, entry)
        : typeset(main, entry);
      if (!timeline.duration()) return;
      const source =
        main.dataset.returning === "text"
          ? previewText(main)?.source
          : undefined;
      const surroundings = source ? groupSurroundings(source) : [];
      for (const element of surroundings) element.dataset.restoreColumn = "";
      const events = new AbortController();
      if (exit) scope.current?.append(exit);
      const paper = main.closest(".paper");
      paper?.setAttribute("data-reading-motion", "");
      function stop() {
        paper?.removeAttribute("data-reading-motion");
        for (const element of surroundings)
          delete element.dataset.restoreColumn;
        events.abort();
        exit?.remove();
        timeline.revert();
        if (main) {
          delete main.dataset.printing;
          delete main.dataset.returning;
        }
      }
      // Start on a fresh tick so restoring the feed cannot consume the
      // return journey before its first frame has been painted.
      if (!entry.returning) main.dataset.printing = "";
      timeline.eventCallback("onComplete", stop);
      if (exit) timeline.call(() => exit.remove(), [], 0.24);
      timeline.pause(0);
      gsap.ticker.add(() => {
        if (!events.signal.aborted) timeline.play();
      }, true);
      const options = { signal: events.signal, capture: true };
      window.addEventListener("pointerdown", stop, options);
      window.addEventListener("keydown", stop, options);
      window.addEventListener("wheel", stop, options);
      window.addEventListener("resize", stop, options);
      reduce.addEventListener("change", stop, options);
      return stop;
    },
    { scope, dependencies: [entry], revertOnUpdate: true },
  );
}
