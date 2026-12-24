import { useSyncExternalStore } from "react";

// Resolve the layout on the first render. Deferring the decision to an effect
// can insert an entire column above a story after Back restored its position.
function mediaQuery(query: string) {
  function subscribe(notify: () => void) {
    const media = window.matchMedia(query);
    media.addEventListener("change", notify);
    return () => media.removeEventListener("change", notify);
  }
  const matches = () => window.matchMedia(query).matches;
  const serverSnapshot = () => false;
  return function useMediaQuery() {
    return useSyncExternalStore(subscribe, matches, serverSnapshot);
  };
}

export const useEditionIndex = mediaQuery("(min-width: 72rem)");
// At 950px the sheet is capped at 720px and its columns stack.
export const useSingleColumn = mediaQuery("(max-width: 950px)");
export const usePhoneLayout = mediaQuery("(max-width: 767px)");
