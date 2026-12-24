import { useLayoutEffect, useSyncExternalStore } from "react";
import type { homeFeed } from "../model/homeFeed";

import type { Reader } from "../model/ballot";

type Entries = ReturnType<typeof homeFeed>;

// A card can wrap differently in first place, at a new width, or for a
// different voter. Let the browser lay it out normally until measured.
const sizes = new WeakMap<
  Entries[number]["item"],
  {
    width: number;
    index: number;
    reader: Reader;
    height: number;
  }
>();

function subscribe(notify: () => void) {
  window.addEventListener("resize", notify);
  return () => window.removeEventListener("resize", notify);
}

export function useFeedHeights(
  entries: Entries,
  reader: Reader,
  batchSize: number,
) {
  // Read before committing the rows. On mobile a viewport read immediately
  // after inserting them forces layout before we can reuse their heights.
  const viewport = useSyncExternalStore(
    subscribe,
    () => window.innerWidth,
    () => 0,
  );
  useLayoutEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    // Keep every real link mounted and focusable. Exact intrinsic sizes let
    // Back restore the scroll offset before offscreen cards need layout.
    const rows = document.querySelectorAll<HTMLElement>(
      "#reading > :is(.dispatch, .motion-article)",
    );
    function reset(row: HTMLElement) {
      row.style.removeProperty("contain-intrinsic-block-size");
      row.removeAttribute("data-measured");
    }
    if (entries.length <= batchSize) {
      rows.forEach(reset);
      return;
    }
    const indices = new Map<Element, number>();
    const observer = new ResizeObserver((changes) => {
      // A resize can arrive before React commits the new width.
      if (window.innerWidth !== viewport) return;
      for (const { target, contentRect } of changes) {
        const index = indices.get(target);
        if (index === undefined || !contentRect.height) continue;
        sizes.set(entries[index].item, {
          width: viewport,
          index,
          reader,
          height: contentRect.height,
        });
      }
    });
    rows.forEach((row, index) => {
      const entry = entries[index];
      if (!entry) return;
      const size = sizes.get(entry.item);
      if (
        size?.width === viewport &&
        size.reader === reader &&
        size.index === index
      ) {
        row.style.containIntrinsicBlockSize = `auto ${size.height}px`;
        row.setAttribute("data-measured", "");
      } else reset(row);
      indices.set(row, index);
      observer.observe(row);
    });
    return () => observer.disconnect();
  }, [entries, reader, viewport, batchSize]);
}
