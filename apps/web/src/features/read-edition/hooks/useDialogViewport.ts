import { useLayoutEffect, useRef } from "react";

// A phone keyboard can shrink just the visual viewport, leaving both dvh
// and layout media queries unchanged. Anchor the sheet above the keyboard.
export function useDialogViewport<T extends HTMLElement>() {
  const content = useRef<T>(null);
  useLayoutEffect(() => {
    const popup = content.current?.closest<HTMLElement>(".s-dialog");
    if (!popup) return;
    const view = window.visualViewport;
    const fit = () => {
      const height = view?.height ?? window.innerHeight;
      const top = view?.offsetTop ?? 0;
      const narrow = (view?.width ?? window.innerWidth) < 560;
      popup.toggleAttribute("data-compact-viewport", height < 630);
      popup.toggleAttribute(
        "data-short-viewport",
        height < (narrow ? 500 : 340),
      );
      popup.style.setProperty("--panel-height", `${height}px`);
      popup.style.setProperty("--panel-top", `${top}px`);
    };
    fit();
    window.addEventListener("resize", fit);
    view?.addEventListener("resize", fit);
    view?.addEventListener("scroll", fit);
    return () => {
      window.removeEventListener("resize", fit);
      view?.removeEventListener("resize", fit);
      view?.removeEventListener("scroll", fit);
      popup.removeAttribute("data-compact-viewport");
      popup.removeAttribute("data-short-viewport");
      popup.style.removeProperty("--panel-height");
      popup.style.removeProperty("--panel-top");
    };
  }, []);
  return content;
}
