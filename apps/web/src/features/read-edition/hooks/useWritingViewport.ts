import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
} from "react";

// A keyboard can resize just the visual viewport, leaving the layout viewport
// and its scrollIntoView calculations unchanged. Keep the submit action in view
// when it fits alongside the field. For large type the field takes priority.
function revealReply(field: HTMLTextAreaElement) {
  if (!field.form || field !== document.activeElement) return;
  const viewport = window.visualViewport;
  const height = viewport?.height ?? window.innerHeight;
  const top = viewport?.offsetTop ?? 0;
  const bounds = field.getBoundingClientRect();
  const bottom = field.form.getBoundingClientRect().bottom;
  const margin = 12;
  const header = 60;
  const room = height - header - margin;
  // Reserve the space below the textarea for the counter and submit row.
  // Excess text scrolls inside the editor, including with an overlay keyboard.
  const availableHeight = room - (bottom - bounds.bottom);
  field.style.setProperty(
    "--reply-height",
    `${Math.max(0, Math.floor(availableHeight))}px`,
  );
  const end = bottom - bounds.top <= room ? bottom : bounds.bottom;
  const overlap = end - (top + height - margin);
  const available = bounds.top - top - header;
  if (overlap > 0 && available > 0)
    window.scrollBy(0, Math.min(overlap, available));
}

// Observe the visible keyboard area as well as text wrapping and new errors.
// Browsers can resize either viewport. Batch the measurements into one frame.
function observeWritingArea(area: HTMLElement, measure: () => void) {
  let frame = 0;
  const queue = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  };
  const observer =
    typeof ResizeObserver === "undefined"
      ? undefined
      : new ResizeObserver(queue);
  observer?.observe(area);
  window.addEventListener("resize", queue);
  window.visualViewport?.addEventListener("resize", queue);
  queue();
  return () => {
    cancelAnimationFrame(frame);
    observer?.disconnect();
    window.removeEventListener("resize", queue);
    window.visualViewport?.removeEventListener("resize", queue);
  };
}

export function useReplyViewport() {
  const [field, setField] = useState<HTMLTextAreaElement | null>(null);
  useEffect(() => {
    if (!field?.form) return;
    const stop = observeWritingArea(field.form, () => revealReply(field));
    return () => {
      stop();
      field.style.removeProperty("--reply-height");
    };
  }, [field]);
  return {
    onFocus: (event: FocusEvent<HTMLTextAreaElement>) =>
      setField(event.currentTarget),
    onBlur: () => setField(null),
  };
}

// A focus change from a field to Review draft must not unfold the sheet mid-tap.
// Keep the compact layout for as long as the writing area itself is short.
export function useMotionViewport(choosing: boolean) {
  const desk = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const area = desk.current;
    if (!area || choosing) return;
    const drawer = area.closest<HTMLElement>('[data-slot="drawer-popup"]');
    const controls = area.querySelector<HTMLElement>(".motion-controls");
    function fit() {
      if (!area || !controls) return;
      const view = window.visualViewport;
      const height = view?.height ?? window.innerHeight;
      const compact = height < 610;
      area.toggleAttribute("data-compact", compact);
      area.toggleAttribute("data-short", compact && height < 385);
      const top = view?.offsetTop ?? 0;
      // An overlay keyboard changes the available paper height without
      // resizing the layout viewport. Move the entire drawer above it.
      drawer?.style.setProperty("--motion-height", `${height}px`);
      drawer?.style.setProperty("--motion-top", `${top}px`);
      if (!compact && !drawer) return;
      const inset = Math.max(0, window.innerHeight - height - top);
      area.style.setProperty("--keyboard-inset", `${inset}px`);
      const field = document.activeElement;
      if (!(field instanceof HTMLTextAreaElement) || !area.contains(field))
        return;
      // The drawer scrolls independently of the page behind it. Keep
      // the active field and any correction clear of the sticky controls.
      const popup = drawer ? area : area.closest('[role="dialog"]');
      const bounds = popup?.getBoundingClientRect();
      const start = Math.max(top, bounds?.top ?? top);
      const end = Math.min(top + height, bounds?.bottom ?? top + height);
      const block = field.closest(".motion-field")?.getBoundingClientRect();
      if (!block) return;
      const footer =
        getComputedStyle(controls).position === "sticky"
          ? controls.getBoundingClientRect().height
          : 0;
      const available = end - start - footer - 24;
      // When the whole field cannot fit, follow the last line only while
      // writing at the end. Leave edits within the text to native scrolling.
      const fits = block.height <= available;
      if (!fits && (!drawer || field.selectionStart !== field.value.length))
        return;
      const overlap = block.bottom - (end - footer - 12);
      const scroller = popup ?? window;
      if (overlap > 0) scroller.scrollBy(0, Math.ceil(overlap));
      else if (fits && block.top < start + 8)
        scroller.scrollBy(0, Math.floor(block.top - start - 8));
    }
    fit();
    const stop = observeWritingArea(area, fit);
    area.addEventListener("focusin", fit);
    window.visualViewport?.addEventListener("scroll", fit);
    return () => {
      stop();
      area.removeEventListener("focusin", fit);
      window.visualViewport?.removeEventListener("scroll", fit);
      drawer?.style.removeProperty("--motion-height");
      drawer?.style.removeProperty("--motion-top");
      area.removeAttribute("data-compact");
      area.removeAttribute("data-short");
      area.style.removeProperty("--keyboard-inset");
    };
  }, [choosing]);
  return desk;
}
