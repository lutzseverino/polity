import { useEffect, useRef, useState } from "react";

import type {
  Dialog,
  EditionLocation,
  EditionNavigation,
  ProposalAccess,
} from "../model/navigation";
import { focusDialogOpener, focusPanel, focusSearchOpener } from "./focus";
import type { ReadingView, useReadingHistory } from "./useReadingHistory";

type OpenDialog = {
  panel: Dialog;
  opener?: HTMLElement;
  id?: number;
  resume?: boolean;
  requestedBallot?: number;
  revealedStory?: number;
};

export function useEditionDialogs(
  navigation: EditionNavigation,
  history: ReturnType<typeof useReadingHistory>,
  view: ReadingView,
) {
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const [pen, setPen] = useState("");
  const panel = dialog?.panel ?? null;
  const panelFocus = useRef<HTMLDivElement>(null);
  const onDismiss = useRef<(() => void) | null>(null);
  const returnFocus = useRef<OpenDialog | null>(null);
  useEffect(() => {
    // Wait for React to commit the updated page before finding the opener.
    const closed = returnFocus.current;
    returnFocus.current = null;
    if (panel) {
      focusPanel(panelFocus.current);
      if (panel !== "edition") return;
      // The ballot button unmounts. Base UI may reclaim focus on its popup.
      const frame = requestAnimationFrame(() => {
        if (
          document.activeElement?.matches(
            '[data-slot="dialog-content"],[data-slot="drawer-popup"]',
          )
        )
          focusPanel(panelFocus.current);
      });
      return () => cancelAnimationFrame(frame);
    }
    if (!closed) return;
    const frame =
      closed.panel === "search"
        ? requestAnimationFrame(focusSearchOpener)
        : focusDialogOpener(closed);
    // Continuing into another page after signup gives that page focus.
    // Cancel a queued return to the opener when the destination changes.
    return () => cancelAnimationFrame(frame);
  }, [panel, view.page, view.id]);

  function showDialog(next: Dialog, id?: number, continuing = false) {
    const resume = continuing || !!dialog?.resume;
    const auth = next === "login" || next === "signup";
    // A replacement confirmation becomes the editor in the same history
    // entry. Save the initiating row now, before focus moves into the dialog.
    if (
      !dialog &&
      (view.page === "group" || next === "replace" || next === "switchPost")
    )
      history.rememberPosition(navigation.read() ?? view, "reading");
    if (!dialog || (resume && auth)) {
      history.writeEntry(
        {
          ...view,
          dialog: true,
          fromEdition: true,
          proposalTrail: navigation.read()?.proposalTrail,
          ...(next === "search" ? { searchEntry: Date.now() } : {}),
          ...(next === "invite" || (resume && auth)
            ? { proposalDialog: next }
            : {}),
        },
        !!dialog,
      );
    }
    if (next === "search") history.restoreSearch();
    if (next === "signup" || next === "join") {
      setPen("");
    }

    // A login and its ballot share one history entry and one opener.
    const opener = dialog ? dialog.opener : document.activeElement;
    setDialog({
      panel: next,
      opener:
        next !== "search" && opener instanceof HTMLElement ? opener : undefined,
      id: id ?? dialog?.id,
      requestedBallot: auth ? (id ?? dialog?.requestedBallot) : undefined,
      resume,
    });
  }

  function linkAuth(next: "login" | "signup") {
    showDialog(next, undefined, true);
  }

  function revealVote(id: number) {
    setDialog({
      ...dialog,
      panel: "edition",
      requestedBallot: undefined,
      revealedStory: id,
    });
  }

  function dismiss(restore: boolean, focusOpener = true) {
    returnFocus.current = restore && focusOpener ? dialog : null;
    setDialog(null);
    const complete = onDismiss.current;
    onDismiss.current = null;
    if (!restore || !dialog) return;
    complete?.();
  }

  function close(restore = true) {
    if (restore && navigation.read()?.dialog) {
      if (dialog?.requestedBallot !== undefined)
        setDialog({ ...dialog, requestedBallot: undefined });
      navigation.back();
      return;
    }
    dismiss(restore);
  }

  // Back can be asynchronous. Deliver feedback only after the returning
  // history entry clears the old page's notices and dismisses the dialog.
  function closeThen(complete: () => void) {
    onDismiss.current = complete;
    const depth = navigation.read()?.draftOrigin?.depth;
    if (panel === "discardDraft" && depth) navigation.go(-depth);
    else close();
  }

  // Restoring or dismissing a dialog takes precedence over the reading position.
  function restoreDialog(state: EditionLocation, access: ProposalAccess) {
    if (state.searchEntry !== undefined) {
      history.restoreSearch(state.searchEntry);
      setDialog({ panel: "search" });
      return true;
    }
    const proposal = state.proposalDialog;
    if (
      proposal &&
      access.hasDraft &&
      (proposal === "invite" ? access.signedIn : !access.signedIn)
    ) {
      setDialog({ panel: proposal, resume: proposal !== "invite" });
      return true;
    }
    if (!dialog) return false;
    // A discarded draft's opener disappeared with the editor. Restore the
    // original page's saved reading position instead.
    if (panel === "discardDraft" && !state.dialog) {
      dismiss(true, false);
      return false;
    }
    // Forward to a search result lets the destination take focus.
    const samePage =
      state.page === view.page && (!view.page || state.id === view.id);
    dismiss(panel !== "search" || samePage);
    return true;
  }

  return {
    panel,
    panelFocus,
    selected: dialog?.id ?? view.id,
    requestedBallot: dialog?.requestedBallot,
    resume: !!dialog?.resume,
    reveal: dialog?.revealedStory !== undefined,
    pen,
    setPen,

    promptSignup: () => {
      setPen("");
      setDialog({ panel: "signup" });
    },
    showDialog,
    linkAuth,
    revealVote,
    close,
    closeThen,
    restoreDialog,
  };
}
