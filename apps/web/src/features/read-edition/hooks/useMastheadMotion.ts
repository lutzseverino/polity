import { gsap } from "gsap";
import { useEffect, useEffectEvent, useRef, type RefObject } from "react";

const releaseDistance = 68;
// The full press cycle belongs to release. During a drag, only the
// small offsets on the type blocks respond to tension.
function printRun(logo: HTMLElement) {
  const animations =
    logo
      .getAnimations?.({ subtree: true })
      .filter(
        (animation) =>
          "animationName" in animation &&
          String(animation.animationName).startsWith("edition-"),
      ) ?? [];
  for (const animation of animations) {
    animation.currentTime = 0;
    animation.play();
  }
}

export function useMastheadMotion(
  header: RefObject<HTMLElement | null>,
  mobile: boolean,
  disabled: boolean,
  refresh: () => void,
) {
  const onRefresh = useEffectEvent(refresh);
  const tap = useRef<() => void>(() => {});
  useEffect(() => {
    const root = header.current;
    const sheet = root?.closest<HTMLElement>(".sheet");
    const logo = root?.querySelector<HTMLElement>("#home");
    if (!root || !sheet || !logo || disabled) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const events = new AbortController();
    const { signal } = events;
    let spring: gsap.core.Timeline | undefined;
    let pulling = false;
    let origin: { x: number; y: number; nativeScroll: boolean } | undefined;
    let distance = 0;
    function clearSpace() {
      root?.removeAttribute("data-stretching");
      root?.style.removeProperty("--press-space");
    }
    function settle(tapped: boolean) {
      spring?.kill();
      if (reduce.matches) {
        clearSpace();
        return;
      }
      root?.setAttribute("data-stretching", "");
      spring = gsap.timeline({ onComplete: clearSpace });
      if (tapped)
        spring.to(root, {
          "--press-space": "24px",
          duration: 0.175,
          ease: "power2.out",
        });
      spring.to(root, {
        "--press-space": "0px",
        duration: 0.52,
        delay: tapped ? 0.04 : 0,
        ease: "back.out(1.05)",
      });
    }
    tap.current = () => {
      if (reduce.matches) return;
      printRun(logo);
      if (mobile) settle(true);
    };
    const move = (event: TouchEvent) => {
      if (!origin) return;
      if (event.touches.length !== 1) {
        release(true);
        return;
      }
      const touch = event.touches[0];
      // A drag starting below the masthead first scrolls normally. Native
      // scrolling can make later moves non-cancelable. Keep observing them
      // and only count distance beyond the top toward refresh.
      if (window.scrollY > 0 && !pulling) {
        if (touch.clientY < origin.y - 4) {
          release(true);
          return;
        }
        origin = { ...origin, x: touch.clientX, y: touch.clientY };
        return;
      }
      const dy = touch.clientY - origin.y;
      if (!pulling) {
        if (dy <= 0 || Math.abs(touch.clientX - origin.x) > dy) {
          release(true);
          return;
        }
        if (dy < 3) return;
        spring?.kill();
        root.setAttribute("data-stretching", "");
        pulling = true;
      }
      if (event.cancelable && !origin.nativeScroll) event.preventDefault();
      distance = Math.max(0, dy);
      const travel = 1 - Math.exp(-distance / 90);
      root.dataset.pull =
        distance >= releaseDistance
          ? "ready"
          : reduce.matches || travel > 0.39
            ? "pulling"
            : "starting";
      root.style.setProperty(
        "--press-space",
        reduce.matches ? "32px" : `${travel * 76}px`,
      );
      if (!reduce.matches)
        logo.style.setProperty("--type-tension", String(travel));
    };
    function release(cancel = false) {
      sheet?.removeEventListener("touchmove", move);
      origin = undefined;
      if (!pulling) return;
      const commit = !cancel && distance >= releaseDistance;
      pulling = false;
      logo?.style.removeProperty("--type-tension");
      if (commit && logo && !reduce.matches) printRun(logo);
      distance = 0;
      root?.removeAttribute("data-pull");
      settle(false);
      if (commit) onRefresh();
    }
    if (mobile) {
      sheet.addEventListener(
        "touchstart",
        (event) => {
          if (event.touches.length !== 1) {
            release(true);
            return;
          }
          if (
            window.scrollY > window.innerHeight ||
            (window.visualViewport?.scale ?? 1) !== 1 ||
            (event.target instanceof Element &&
              event.target.closest(
                "input,textarea,select,[contenteditable=true],.phone-nav",
              ))
          )
            return;
          const touch = event.touches[0];
          origin = {
            x: touch.clientX,
            y: touch.clientY,
            nativeScroll: window.scrollY > 0,
          };
          sheet.addEventListener("touchmove", move, {
            passive: origin.nativeScroll,
            signal,
          });
        },
        { signal, passive: true },
      );
      sheet.addEventListener("touchend", () => release(), { signal });
      sheet.addEventListener("touchcancel", () => release(true), { signal });
    }
    return () => {
      events.abort();
      tap.current = () => {};
      spring?.kill();
      logo.style.removeProperty("--type-tension");
      delete root.dataset.pull;
      clearSpace();
    };
  }, [header, mobile, disabled]);
  return () => tap.current();
}
