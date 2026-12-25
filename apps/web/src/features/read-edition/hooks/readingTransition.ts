import type { Page } from "../model/navigation";

export type TextPosition = {
  top: number;
  left: number;
  fontSize: number;
  height: number;
  width: number;
};
export type ReadingEntry = {
  page: Page | "feed";
  headline?: TextPosition;
  excerpt?: TextPosition;
  sheet?: TextPosition;
  origin?: { key: number; id: string };
  returning?: string;
};

function position(element: Element | null) {
  if (!element) return;
  const { top, bottom, left, width, height } = element.getBoundingClientRect();
  if (!width || bottom <= 0 || top >= window.innerHeight) return;
  return {
    top,
    left,
    height,
    width,
    fontSize: parseFloat(getComputedStyle(element).fontSize),
  };
}

export function previewText(item: HTMLElement) {
  // Group navigation restores the link. Streams restore the whole row.
  const source =
    item.closest<HTMLElement>("[data-preview]") ??
    item.querySelector<HTMLElement>("[data-preview]");
  if (!source) return;
  if (source.dataset.preview === "letter") return { source, sheet: source };
  return {
    source,
    headline: source.querySelector<HTMLElement>(
      '[data-preview-part="headline"]',
    ),
    excerpt: source.querySelector<HTMLElement>('[data-preview-part="lead"]'),
  };
}

// Match only the visit immediately behind this detail. Other history jumps
// (including closing dialogs) retain ordinary scroll and focus restoration.
export function returningReading(entry: ReadingEntry | undefined, key: number) {
  if (
    !entry?.origin ||
    entry.origin.key !== key ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  )
    return;
  // Read the outgoing title now. Once the history update commits, its
  // position is lost and the feed will already be at its saved scroll offset.
  const { page, origin } = entry;
  const result: ReadingEntry = { page, returning: origin.id };
  if (
    origin.id !== "reading" &&
    (page === "story" || page === "post" || page === "decision")
  ) {
    const detail = document.querySelector(`#reading[data-page="${page}"]`);
    const heading = detail?.querySelector(
      '[data-print="headline"], #decision-heading',
    );
    if (heading) result.headline = position(heading);
    else if (detail && page === "post")
      result.sheet = position(detail.querySelector(".correspondence"));
  }
  return result;
}

// Leave the document and its scrollbar out of the animation. This inert
// layer holds only the visible rows until the live title has passed them.
const outgoing = new WeakMap<ReadingEntry, HTMLElement>();

export function takeColumns(entry: ReadingEntry) {
  const layer = outgoing.get(entry);
  outgoing.delete(entry);
  return layer;
}

// On Back the real group has already been restored. Collect visible sibling
// branches once, leaving the live headline and all its ancestors in place.
export function groupSurroundings(source: HTMLElement) {
  const group = source.closest(".edition-group");
  const visible: HTMLElement[] = [];
  if (!group) return visible;
  const lower = window.innerHeight;
  const upper = -0.4 * lower;
  for (
    let node = source;
    node !== group && node.parentElement;
    node = node.parentElement
  ) {
    for (const sibling of node.parentElement.children) {
      if (
        sibling === node ||
        !(sibling instanceof HTMLElement) ||
        sibling.matches(".group-sections")
      )
        continue;
      const box = sibling.getBoundingClientRect();
      if (box.height && box.bottom > upper && box.top < lower)
        visible.push(sibling);
    }
  }
  return visible;
}

function copyColumns(source: HTMLElement) {
  const spread = source.closest<HTMLElement>(".columns, .destination");
  if (!spread) return;
  const { top, left, width } = spread.getBoundingClientRect();
  const layer = document.createElement("div");
  layer.className = "outgoing-edition";
  layer.style.left = `${left}px`;
  layer.style.width = `${width}px`;
  layer.inert = true;
  layer.setAttribute("aria-hidden", "true");
  // The main column exits down by 40vh. Keep that much above the
  // viewport, but nothing below the fixed navigation can come into view.
  const navigation = document.querySelector(".phone-nav");
  const bottom = navigation?.getBoundingClientRect().top || window.innerHeight;
  const topLimit = -window.innerHeight * 0.4;
  // A spacer preserves column geometry without duplicating offscreen posts.
  function copy(node: Element): Element {
    // Back stays mounted on the destination. Reserve its space without
    // carrying a second set of controls across the moving headline.
    if (node.matches(".story-nav")) {
      const spacer = document.createElement("div");
      spacer.style.height = `${node.getBoundingClientRect().height}px`;
      return spacer;
    }
    if (
      node.matches(
        ".columns > aside, .columns > main, .motion-article, .backchat-post, .proceeding",
      )
    ) {
      const box = node.getBoundingClientRect();
      if (box.bottom <= topLimit || box.top >= bottom || !box.height) {
        const spacer = node.cloneNode(false) as HTMLElement;
        spacer.style.height = `${box.height}px`;
        return spacer;
      }
    }
    // Only descend into the feed and the path to the moving headline.
    // Let the browser copy each visible sibling (including its SVGs) at once.
    if (
      !node.contains(source) &&
      !node.matches(
        ".columns > main, .group-dispatches, .group-motions, .group-stream, .group-stream > section",
      )
    )
      return node.cloneNode(true) as Element;
    if (node === source) {
      const lifted = node.cloneNode(true) as Element;
      lifted.setAttribute("data-lift", "");
      return lifted;
    }
    const clone = node.cloneNode(false) as Element;
    for (const child of node.childNodes)
      clone.append(child instanceof Element ? copy(child) : child.cloneNode());
    return clone;
  }
  const content = copy(spread) as HTMLElement;
  if (spread.dataset.page === "group") {
    // Clip at the last pinned row so hidden posts cannot slide out of
    // the outgoing snapshot when a reader opens a motion mid-scroll.
    const header =
      spread.querySelector(".group-sections[data-pinned]") ??
      spread.querySelector(".story-nav");
    const visible = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
    content.style.clipPath = `inset(${Math.max(0, visible - top)}px 0 0)`;
  }
  Object.assign(content.style, {
    position: "absolute",
    left: "0",
    top: `${top}px`,
    width: `${width}px`,
    margin: "0",
  });
  layer.append(content);
  for (const el of layer.querySelectorAll("[id]")) el.removeAttribute("id");
  for (const el of layer.querySelectorAll("a[href]"))
    el.removeAttribute("href");
  return layer;
}

export function openReading(
  page: Page,
  origin: HTMLElement | undefined,
  key: number,
  show: (entry: ReadingEntry) => void,
) {
  const motion = page === "story" || page === "decision";
  const item =
    origin?.closest<HTMLElement>(
      motion ? ".motion-article" : ".backchat-post",
    ) ?? origin;
  const preview = item && (motion || page === "post") && previewText(item);
  if (
    !item ||
    !preview ||
    (motion && preview.source.dataset.preview !== "motion") ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ) {
    if (
      [
        "group",
        "story",
        "post",
        "decision",
        "groups",
        "author",
        "backchat",
        "desk",
      ].includes(page)
    ) {
      // Navigation stays mounted across pages. Return the content, never
      // the sidebar button or tab that opened it.
      const link = origin?.closest("nav") ? undefined : origin;
      const row = link?.closest(".motion-article, .backchat-post");
      show({ page, origin: { key, id: link?.id || row?.id || "reading" } });
    } else show({ page });
    return;
  }
  const { source, headline, excerpt, sheet } = preview;
  const entry: ReadingEntry = {
    page,
    headline: position(headline ?? null),
    sheet: position(sheet ?? null),
    excerpt: position(excerpt ?? null),
    origin: { key, id: item.id },
  };
  if (entry.headline || entry.sheet) {
    const layer = copyColumns(source);
    if (layer) outgoing.set(entry, layer);
  }
  show(entry);
}
