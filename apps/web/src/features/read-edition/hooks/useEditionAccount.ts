import { useLingui } from "@lingui/react/macro";
import { isElector } from "../model/ballot";
import type { useCommunity } from "./useCommunity";
import type { useEditionNavigation } from "./useEditionNavigation";

export function useEditionAccount(
  nav: ReturnType<typeof useEditionNavigation>,
  community: ReturnType<typeof useCommunity>,
  groupId: string | undefined,
  ready: boolean,
  clearDrafts: () => void,
) {
  const { t } = useLingui();
  const { signIn, signOut, stories } = community;
  const { openPage, show, say, front, resume } = nav;
  function protectEdits() {
    const edit = community.pendingEdit;
    if (!edit) return false;
    const field = document.getElementById(edit.target);
    if (field && !nav.panel) field.focus();
    else {
      openPage(edit.page, edit.id);
      requestAnimationFrame(() =>
        document.getElementById(edit.target)?.focus(),
      );
    }
    say(t`Save or cancel your edits before switching profiles.`);
    return true;
  }
  function showProfile(
    panel: "login" | "signup" | "join" | "account",
    ballotId?: number,
  ) {
    if ((panel === "account" && community.name) || !protectEdits())
      show(panel, ballotId);
  }
  function account(n: string) {
    if (protectEdits()) return;

    const requestedGroup = nav.panel === "join" ? groupId : undefined;
    signIn(n, false, requestedGroup);
    const ballot = stories.find(
      (story) => story.id === nav.requestedBallot && story.status === "Open",
    );
    if (ballot && isElector(ballot, n)) {
      show("ballot", ballot.id);
      return;
    }
    if (resume && ready) {
      show("publish");
      return;
    }
    // A sticky reading bar already shows the outcome and navigation. Keep
    // account confirmation in the live region instead of covering either.
    const reading =
      nav.page && ["story", "reply", "post", "decision"].includes(nav.page);
    const welcome = () =>
      say(t`Welcome, ${n}.`, reading ? "announce" : "welcome");
    if (ballot) {
      openPage("group", ballot.groupId);
      welcome();
    } else {
      nav.closeThen(welcome);
    }
  }
  function logout() {
    signOut();
    clearDrafts();
    front();
    requestAnimationFrame(() => document.getElementById("home")?.focus());
    say(t`Logged out. You’re reading as a guest.`);
  }
  return { showProfile, account, logout };
}
