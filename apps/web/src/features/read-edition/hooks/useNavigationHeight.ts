import { useLayoutEffect, useRef } from "react";

// Navigation can grow with the reader’s font settings. Keep the index and
// native scroll targets clear of its actual height, including after reflow.
export function useNavigationHeight<T extends HTMLElement>(
  property:
    | "--polity-header-height"
    | "--polity-nav-height"
    | "--polity-page-nav-height"
    | "--polity-group-tabs-height",
) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;
    const measure = () => {
      // Only the resting header positions sticky navigation. Publishing each
      // spring frame to :root invalidates styles across the entire feed.
      if (element.hasAttribute("data-stretching")) return;
      const size = `${element.getBoundingClientRect().height}px`;
      if (root.style.getPropertyValue(property) !== size)
        root.style.setProperty(property, size);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.style.removeProperty(property);
    };
  }, [property]);
  return ref;
}

// A long index belongs to the page scroll. Pin it only if every link
// fits below the masthead, even after expanding groups or resizing text.
export function useStickyIndex() {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const index = ref.current;
    if (!index || typeof ResizeObserver === "undefined") return;
    const update = () => {
      const top = parseFloat(getComputedStyle(index).top);
      const fits =
        top + index.getBoundingClientRect().height <= window.innerHeight;
      if (fits === index.hasAttribute("data-sticky")) return;
      index.toggleAttribute("data-sticky", fits);
      // Expanding groups can unpin the focused summary mid-page.
      index.querySelector(":focus")?.scrollIntoView({ block: "nearest" });
    };
    const observer = new ResizeObserver(update);
    observer.observe(index);
    const header = index.parentElement?.querySelector(".edition-header");
    if (header) observer.observe(header);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);
  return ref;
}
