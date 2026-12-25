import { useEffect, useEffectEvent, useState } from "react";
import type { Dialog } from "../model/navigation";

type Request<Actions> = {
  reason: string;
  opener?: string;
  run?: (actions: Actions) => void;
};

// Retain only the request arguments while signup is open. Run against the
// new reader's actions after the dialog's history entry has been dismissed.
// Cancel and switching to a different profile both abandon the request.
export function useSignupActions<Actions>(
  actions: Actions,
  name: string,
  panel: Dialog | null,
  signup: () => void,
) {
  const [pending, setPending] = useState<Request<Actions>>();
  const finish = useEffectEvent(() => {
    if (!pending) return;
    setPending(undefined);
    if (panel || !name) return;
    // History records the active control as the return point for the editor.
    if (pending.opener)
      document.getElementById(pending.opener)?.focus({ preventScroll: true });
    pending.run?.(actions);
  });
  useEffect(() => {
    if (panel !== "signup") finish();
  }, [panel, name]);

  function guard<Args extends unknown[]>(
    select: (current: Actions) => (...args: Args) => void,
    reason: string,
    continuation: "resume" | "ask-again" = "resume",
  ) {
    return (...args: Args) => {
      if (name) {
        select(actions)(...args);
        return;
      }
      // A ballot or reader poll always requires a fresh, explicit choice.
      setPending({
        reason,
        opener: document.activeElement?.id,
        run:
          continuation === "resume"
            ? (current) => select(current)(...args)
            : undefined,
      });
      signup();
    };
  }
  return { guard, signupReason: pending?.reason };
}
