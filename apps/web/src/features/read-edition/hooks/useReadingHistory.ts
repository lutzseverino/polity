import { useRef, useState } from "react";
import {
  type EditionNavigation,
  type EditionLocation,
  type ProposalAccess,
  restorePage,
  isProposalPage,
} from "../model/navigation";
import { rememberOrigin, focusAnchor, type ReadingPosition } from "./focus";

type SearchState = { query: string; result?: string };

export type ReadingView = Pick<
  EditionLocation,
  | "section"
  | "g"
  | "page"
  | "id"
  | "groupView"
  | "mapTarget"
  | "postView"
  | "office"
  | "readingEntry"
  | "replyId"
  | "localSession"
  | "localReply"
  | "readingGroup"
  | "filedMotion"
  | "background"
>;

type Filing = ReadingView & { filedMotion: number };

function filingAnchor({ page, filedMotion }: Filing) {
  return page === "group" ? `proceeding-${filedMotion}` : `m${filedMotion}`;
}

export function readingView(
  location: EditionLocation | undefined,
  access: ProposalAccess,
): ReadingView {
  return {
    section: location?.section ?? "Home",
    g: location?.g ?? "",
    page: restorePage(location?.page, access),
    background: location?.background,
    id: location?.id,
    replyId: location?.replyId,
    localSession: location?.localSession,
    localReply: location?.localReply,
    readingGroup: location?.readingGroup,
    postView: location?.postView,
    groupView: location?.groupView,
    mapTarget: location?.mapTarget,
    office: location?.office,
    readingEntry: location?.readingEntry,
    filedMotion: location?.filedMotion,
  };
}

// Only opaque keys are written to history. Search text and reading positions
// are local to the current edition, and separate for each visit to a page.
export function useReadingHistory(navigation: EditionNavigation) {
  const searches = useRef(new Map<number, SearchState>());
  const directoryQueries = useRef(new Map<number, string>());
  const [directoryQuery, setDirectoryQuery] = useState("");
  function updateDirectoryQuery(query: string) {
    directoryQueries.current.set(navigation.read()?.readingEntry ?? 0, query);
    setDirectoryQuery(query);
  }
  const positions = useRef(new Map<number, ReadingPosition>());
  const serial = useRef(0);
  const filing = useRef<Filing | null>(null);
  // Leaving through the masthead and resuming can create several separate
  // visits to one draft. Keep only the history keys, never the draft text.
  const draftVisits = useRef(new Set<number>());
  const published = useRef(new Map<number, Filing>());
  const [search, setSearch] = useState<SearchState>({ query: "" });
  function updateSearch(next: SearchState) {
    const key = navigation.read()?.searchEntry;
    if (key !== undefined) searches.current.set(key, next);
    setSearch(next);
  }
  function restoreSearch(key?: number) {
    setSearch(
      key === undefined
        ? { query: "" }
        : (searches.current.get(key) ?? { query: "" }),
    );
  }
  // TanStack coalesces a replace and a push in one event. Issue the key
  // with the destination so opening a link only writes history once.
  // Reserve zero for a direct visit with no previous edition state.
  function writeEntry(location: EditionLocation, replace: boolean) {
    // Publishing replaces the editor. Its predecessor remains the same
    // even when the writer switches between motion and post first.
    const current = navigation.read();
    const previousPage = replace
      ? current?.previousPage
      : current?.dialog
        ? undefined
        : current?.page;
    // A resumed proof may have no earlier steps. Count actual pushes, including
    // the editor, and keep the original position through dialog replacements.
    const prior = current?.draftOrigin;
    const draftOrigin =
      location.dialog ||
      location.page === "writer" ||
      isProposalPage(location.page)
        ? {
            depth: (prior?.depth ?? 0) + (replace ? 0 : 1),
            replaceGroup:
              prior?.replaceGroup ??
              (current?.page === "group" &&
                !!current.fromEdition &&
                !current.groupView),
          }
        : undefined;
    const next = {
      ...location,
      previousPage,
      draftOrigin,
      readingEntry: ++serial.current,
    };
    if (isProposalPage(next.page)) draftVisits.current.add(next.readingEntry);
    if (next.page === "groups" && !next.dialog) setDirectoryQuery("");
    navigation.write(next, replace);
    return next;
  }
  function resetDraftVisits() {
    draftVisits.current.clear();
  }
  // Push from the preceding visit so Forward cannot reopen the draft. A
  // group feed opened in this edition is itself replaced by the filed feed.
  // Keep a direct link or another group section as a real return destination.
  function fileProposal(landing: Filing) {
    const current = navigation.read();
    const origin = current?.draftOrigin;
    const depth =
      (origin?.depth ?? 0) +
      (landing.page === "group" && origin?.replaceGroup ? 1 : 0);
    for (const key of draftVisits.current) published.current.set(key, landing);
    resetDraftVisits();
    filing.current = landing;
    if (depth) navigation.go(-depth);
    else finishFiling(current);
  }
  function finishFiling(entry?: EditionLocation) {
    const landing = filing.current;
    if (!landing) return false;
    filing.current = null;
    // A direct editor link has no earlier edition visit to push from.
    const replace = isProposalPage(entry?.page);
    const next = writeEntry({ ...landing, fromEdition: !replace }, replace);
    // Browser scroll restoration runs after popstate. Focus the new motion
    // after that traversal, and again on Forward.
    const anchor = filingAnchor(landing);
    positions.current.set(next.readingEntry, { anchor });
    requestAnimationFrame(() => focusAnchor(anchor));
    return true;
  }
  function restoreEntry(
    state: EditionLocation,
    access: ProposalAccess,
    revealed: boolean,
  ): EditionLocation {
    const draftKey = state.readingEntry ?? 0;
    const landing = published.current.get(draftKey);
    const page = restorePage(state.page, access);
    let next = state;
    if (landing && isProposalPage(state.page)) {
      // A separate visit before resuming the draft cannot be removed without
      // losing intervening pages. Show the same group or feed there too.
      published.current.delete(draftKey);
      positions.current.set(draftKey, { anchor: filingAnchor(landing) });
      next = {
        ...landing,
        readingEntry: draftKey,
        fromEdition: state.fromEdition,
      };
    } else if (page !== state.page) {
      // Forward may revisit a proof after the writer made the draft invalid.
      // Keep the entry aligned with the editor so the next Edit returns here.
      next = {
        ...state,
        page,
        proposalTrail: undefined,
        proposalDialog: undefined,
      };
    }
    if (revealed && next.section === "Open votes")
      next = { ...next, section: "Home" };
    if (next.page === "groups" && !next.dialog)
      setDirectoryQuery(
        directoryQueries.current.get(next.readingEntry ?? 0) ?? "",
      );
    if (next !== state) navigation.write(next, true);
    return next;
  }
  function rememberPosition(
    location: EditionLocation,
    fallback: string,
    origin?: HTMLElement,
  ) {
    // A direct link can be the first visit without a generated reading key.
    if (isProposalPage(location.page))
      draftVisits.current.add(location.readingEntry ?? 0);
    positions.current.set(
      location.readingEntry ?? 0,
      rememberOrigin(fallback, origin),
    );
  }
  function savedPosition(location: EditionLocation) {
    return positions.current.get(location.readingEntry ?? 0);
  }
  return {
    directoryQuery,
    updateDirectoryQuery,
    search,
    updateSearch,
    restoreSearch,
    writeEntry,
    resetDraftVisits,
    fileProposal,
    finishFiling,
    restoreEntry,
    rememberPosition,
    savedPosition,
  };
}
