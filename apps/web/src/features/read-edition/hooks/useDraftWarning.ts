import { useLingui } from "@lingui/react/macro";
import type { EditionNavigation } from "../model/navigation";
import { useEffect } from "react";

// Drafts belong to the current demo identity. Warn before losing work on
// reload, without writing private text into shared browser storage.
export function useDraftWarning(
  dirty: boolean,
  guardExit: EditionNavigation["guardExit"],
) {
  const { t } = useLingui();
  const warning = t`Leave the demo? Your unpublished work will be lost.`;
  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    const release = guardExit?.(warning);
    return () => {
      release?.();
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty, guardExit, warning]);
}
