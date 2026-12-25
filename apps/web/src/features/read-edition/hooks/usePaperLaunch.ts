import { useCallback, useLayoutEffect, useRef } from "react";

function shell(frame: HTMLDivElement | null) {
  return frame?.closest<HTMLElement>(".s-dialog.creation");
}

const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

// One origin per launch. The editor can remount while Base UI resolves
// the mobile drawer, so consume it only once the portal is on screen.
export function usePaperLaunch() {
  const origin = useRef<DOMRect | null>(null);
  const launch = useCallback((button: HTMLElement) => {
    button.focus({ preventScroll: true });
    origin.current =
      button.querySelector(".draft-preview")?.getBoundingClientRect() ?? null;
  }, []);
  const unfold = useCallback((frame: HTMLDivElement | null) => {
    const popup = shell(frame);
    const from = origin.current;
    if (!popup || !from) return;
    if (typeof ResizeObserver === "undefined" || reducedMotion()) {
      origin.current = null;
      return;
    }

    // Base UI owns the transition state. Give it the same folded position
    // for both ends so a quick close reverses from the current frame.
    const measure = () => {
      if (popup.hasAttribute("data-ending-style")) return;
      const sheet = popup.querySelector<HTMLElement>(
        ".decision-sheet,.backchat-body",
      );
      if (!sheet) return;
      const paper = sheet.getBoundingClientRect();
      const box = popup.getBoundingClientRect();
      if (!box.width || !paper.width) return;
      const offset = new DOMMatrixReadOnly(getComputedStyle(popup).transform);
      const dx =
        from.x + from.width / 2 - paper.x - paper.width / 2 + offset.m41;
      const dy = from.y - paper.y + offset.m42;
      const top = paper.y - box.y;
      const bottom = box.height - top - Math.min(from.height, paper.height);
      const inset = (box.width - from.width) / 2;
      popup.style.setProperty("--fold-offset", `translate(${dx}px,${dy}px)`);
      popup.style.setProperty(
        "--fold-clip",
        `inset(${top}px ${inset}px ${bottom}px)`,
      );
      popup.setAttribute("data-paper-launch", "");
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(popup);
    const id = requestAnimationFrame(() => {
      origin.current = null;
    });
    return () => {
      cancelAnimationFrame(id);
      observer.disconnect();
      popup.removeAttribute("data-paper-launch");
      popup.style.removeProperty("--fold-offset");
      popup.style.removeProperty("--fold-clip");
    };
  }, []);
  return { launch, unfold };
}

// Only a deliberate change of writing mode should resize the tray with
// motion. Let typing, the on-screen keyboard and viewport changes reflow.
export function useEditorSize(posting: boolean) {
  const frame = useRef<HTMLDivElement>(null);
  const previous = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    const popup = shell(frame.current);
    const start = previous.current;
    previous.current = undefined;
    if (!popup?.animate || !start || reducedMotion()) return;
    const end = popup.getBoundingClientRect().height;
    if (Math.abs(end - start) < 1) return;
    const resize = popup.animate(
      [{ height: `${start}px` }, { height: `${end}px` }],
      { duration: 180, easing: "ease-out", fill: "backwards" },
    );
    // Mounting the new editor can take a full frame. Start the clock
    // when it is ready to paint, including on slower phones.
    resize.startTime = performance.now();
    return () => resize.cancel();
  }, [posting]);
  function beforeSwitch() {
    previous.current = shell(frame.current)?.getBoundingClientRect().height;
  }
  return { frame, beforeSwitch };
}
