import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";

import {
  type EditionNavigation,
  type EditionLocation,
  type LinkTarget,
  type Page,
  type Panel,
  type ProposalAccess,
  type ProposalPage,
  restorePage,
  accountRequired,
  type Section,
  isPage,
  isEditor,
  isProposalPage,
  proposalTransition,
  navigationContext,
} from "../model/navigation";
import type { publishedLinks } from "../model/editionLinks";
import type { ProposalField } from "../model/proposal";
import {
  focusAnchor,
  focusGroupSection,
  focusFeed,
  focusReading,
  focusReply,
  usePageFocus,
  type ReadingPosition,
} from "./focus";
import { useEditionDialogs } from "./useEditionDialogs";
import {
  openReading,
  returningReading,
  type ReadingEntry,
} from "./readingTransition";
import { useEditionFeedback } from "./useEditionFeedback";
import {
  readingView,
  useReadingHistory,
  type ReadingView,
} from "./useReadingHistory";

export function useEditionNavigation(
  navigation: EditionNavigation,
  previewPoll: () => void,
  access: ProposalAccess,
  canLink: ReturnType<typeof publishedLinks>,
) {
  // History can survive a reload, while local posts and their IDs start over.
  const [session] = useState(() =>
    crypto.getRandomValues(new Uint32Array(2)).join("-"),
  );
  function localSession(page: Page, id?: number | string) {
    if (id === undefined) return;
    if (
      page === "post" ||
      page === "author" ||
      page === "story" ||
      page === "reply" ||
      page === "group" ||
      page === "decision"
    )
      return canLink(page, id) ? undefined : session;
  }
  function currentVisit(entry: EditionLocation): EditionLocation {
    return entry.localSession && entry.localSession !== session
      ? { section: entry.section, g: "" }
      : entry;
  }

  function restricted(entry?: EditionLocation) {
    return !!entry && !access.signedIn && accountRequired(entry);
  }
  const [initial] = useState(() => {
    const entry = navigation.read();
    return entry && currentVisit(entry);
  });
  const [view, setView] = useState<
    ReadingView & { entrance?: ReadingEntry; position?: ReadingPosition }
  >(() => readingView(restricted(initial) ? undefined : initial, access));
  // A nested visit replaces the active animation, but each detail still
  // needs the origin of its own return trip. Keep only the keys and IDs.
  const origins = useRef(new Map<number, ReadingEntry["origin"]>());
  const { entrance: motion, position, ...reading } = view;
  const { section, g: filter, page } = reading;
  const history = useReadingHistory(navigation);
  const dialogs = useEditionDialogs(navigation, history, reading);
  const { panel, selected } = dialogs;
  // A direct link can outlive a session. Make dismissal return to a readable
  // page without reopening the protected URL through browser history.
  // Retain only a validated reading destination, never an action, ballot
  // or a previous user's editor state. Dismissing signup cancels the visit.
  type Destination = Pick<EditionLocation, "page" | "section">;
  const [pendingVisit, setPendingVisit] = useState<Destination>();
  const showSignup = useEffectEvent(({ page, section }: Destination) => {
    setPendingVisit({ page, section });
    navigation.write({ section: "Home", g: "" }, true);
    dialogs.promptSignup();
  });
  const [blockedOnLoad] = useState(() => restricted(initial));
  useEffect(() => {
    if (blockedOnLoad && initial) showSignup(initial);
  }, [blockedOnLoad, initial]);
  const continueVisit = useEffectEvent((destination: Destination) => {
    setPendingVisit(undefined);
    if (!access.signedIn || !accountRequired(destination)) return;
    const target = restorePage(destination.page, access);
    if (target) openPage(target);
    else {
      front(destination.section);
      focusReading();
    }
  });
  useEffect(() => {
    if (pendingVisit && !panel) continueVisit(pendingVisit);
  }, [pendingVisit, panel]);
  const editor = isEditor(page) ? page : undefined;
  const readingPage = editor ? view.background : page;
  const { notice, say, clearNotice } = useEditionFeedback();
  const officeVisit =
    reading.groupView === "government"
      ? (reading.readingEntry ?? 0)
      : undefined;
  const pageFocus = usePageFocus(
    // A ballot temporarily selects a motion without leaving the group.
    reading,
    panel,
    reading.office ? officeVisit : undefined,
    position,
  );
  const lastProposalPage = useRef<ProposalPage>("write");
  useEffect(() => {
    if (isProposalPage(page)) lastProposalPage.current = page;
  }, [page]);
  function resumeProposal() {
    const step = restorePage(lastProposalPage.current, access);
    openPage(isProposalPage(step) ? step : "write");
  }

  const restoreHistory = useEffectEvent((visit: EditionLocation) => {
    const entry = currentVisit(visit);
    if (restricted(entry)) {
      setView(readingView(undefined, access));
      showSignup(entry);
      return;
    }
    if (history.finishFiling(entry)) return;
    clearNotice();
    const state = history.restoreEntry(entry, access, dialogs.reveal);
    const restored = readingView(state, access);
    const origin = origins.current.get(reading.readingEntry ?? 0);
    const entrance =
      panel || state.dialog
        ? restored.page === page && restored.id === reading.id
          ? motion
          : undefined
        : returningReading(
            { page: page ?? "feed", origin },
            state.readingEntry ?? 0,
          );
    if (restored.page === "poll") previewPoll();
    // Editors mount in a dialog. Its field takes focus on both Back and
    // Edit, even when the editor was previously left through Review.
    const handled =
      dialogs.restoreDialog(state, access) || isEditor(restored.page);
    const saved = handled ? undefined : history.savedPosition(state);
    setView({ ...restored, entrance, position: saved });
    if (!handled && !saved && !state.page) focusReading();
  });
  useEffect(
    () => navigation.listen((state) => restoreHistory(state)),
    [navigation],
  );

  function openPage(
    target: Page,
    id = selected,
    options: LinkTarget & {
      editField?: ProposalField;
      origin?: HTMLElement;
      replace?: boolean;
    } = {},
  ) {
    if (!access.signedIn && accountRequired({ page: target, section })) {
      setPendingVisit({ page: target, section });
      dialogs.showDialog("signup");
      return;
    }
    clearNotice();
    const current = navigation.read();
    if (
      options.replyId !== undefined &&
      view.replyId === options.replyId &&
      target === page &&
      view.id === id &&
      !panel
    ) {
      focusReply(options.replyId);
      return;
    }
    // A receipt can offer the next ballot. Only dismiss it when its
    // motion is the one underneath, independent of the dialog selection.
    if (
      (panel === "edition" || panel === "ballot") &&
      target === "story" &&
      page === target &&
      view.id === id
    ) {
      dialogs.close();
      return;
    }
    // A fast second activation can reach the same opener before React
    // commits the drawer. The history write is already visible at that point.
    if (
      isEditor(target) &&
      current?.page === target &&
      !panel &&
      !options.replace
    )
      return;
    // A deleted detail can already have its destination immediately behind it.
    if (options.replace && current?.previousPage === target) {
      navigation.back();
      return;
    }
    if (
      page === "groups" &&
      target === "groups" &&
      !panel &&
      !options.replace
    ) {
      document
        .getElementById("directory-title")
        ?.scrollIntoView?.({ block: "center" });
      document
        .querySelector<HTMLElement>(".group-directory input")
        ?.focus({ preventScroll: true });
      return;
    }
    // A repeat tap on a section returns to its first item. It must not
    // replace a selected office or make Back visit the same section twice.
    const sameGroup = page === "group" && target === "group" && selected === id;
    if (
      sameGroup &&
      !panel &&
      !options.office &&
      !options.mapTarget &&
      !options.replace &&
      options.groupView === view.groupView
    ) {
      if (current?.fromMap && options.groupView === "government") {
        navigation.back();
        return;
      }
      if (!view.mapTarget && !view.office) {
        focusGroupSection(options.groupView);
        return;
      }
    }
    const location = current ?? view;
    const step = proposalTransition(page, target, panel, location);
    if (target === "write" && page !== "write" && isProposalPage(page))
      pageFocus.requestEdit(options.editField ?? "rule");
    if (step.back !== undefined) {
      if (step.back) navigation.go(-step.back);
      return;
    }
    const switching = Boolean(editor && isEditor(target));
    if (!options.replace && !panel && !editor)
      history.rememberPosition(
        location,
        page || id === undefined ? "reading" : `m${id}`,
        options.origin,
      );
    // Keep the group behind the editor through review, polls and filing.
    const background = isProposalPage(page) ? view.background : readingPage;
    const next = {
      section,
      g: filter,
      page: target,
      replyId: options.replyId,
      localSession: localSession(target, id),
      localReply: options.localReply,
      readingGroup: ["story", "reply", "decision", "post", "author"].includes(
        target,
      )
        ? readingPage === "group"
          ? view.id
          : view.readingGroup
        : undefined,
      postView: target === "post" ? options.postView : undefined,
      mapTarget:
        target === "group" && options.groupView === "government"
          ? options.mapTarget
          : undefined,
      office:
        target === "group" && options.groupView === "government"
          ? options.office
          : undefined,
      groupView:
        target === "group"
          ? options.groupView
          : isEditor(target) || isProposalPage(target)
            ? view.groupView
            : undefined,
      id,
      background:
        isEditor(target) || (isProposalPage(target) && background === "group")
          ? background
          : undefined,
    };
    const entry = history.writeEntry(
      {
        ...next,
        fromEdition: true,
        proposalTrail: step.trail,
        fromMap:
          sameGroup &&
          view.groupView === "government" &&
          !view.mapTarget &&
          !view.office &&
          !!next.mapTarget,
      },
      options.replace ||
        (panel !== "search" && (!!panel || page === "writer" || switching)),
    );
    dialogs.close(false);
    if (
      next.office ||
      next.mapTarget ||
      next.postView ||
      next.replyId !== undefined
    ) {
      // Jump straight to the requested part of the page, skipping the
      // animation that carries the headline to the top of an article.
      // Keep the activating row for the return trip.
      if (next.postView && options.origin?.id)
        origins.current.set(entry.readingEntry, {
          key: current?.readingEntry ?? 0,
          id: options.origin.id,
        });
      setView({ ...next, readingEntry: entry.readingEntry });
      return;
    }
    if (
      sameGroup &&
      (options.groupView !== view.groupView || view.mapTarget || view.office)
    ) {
      origins.current.set(entry.readingEntry, {
        key: location.readingEntry ?? 0,
        id: "reading",
      });
      setView({ ...next, readingEntry: entry.readingEntry });
      requestAnimationFrame(() => focusGroupSection(options.groupView));
      return;
    }
    if (page === target && view.id === id) {
      setView(next);
      window.scrollTo(0, 0);
      focusReading();
    } else {
      openReading(
        target,
        options.origin,
        current?.readingEntry ?? 0,
        (entrance) => {
          if (entrance.origin)
            origins.current.set(entry.readingEntry, entrance.origin);
          setView({ ...next, readingEntry: entry.readingEntry, entrance });
        },
      );
    }
    if (target === "poll") previewPoll();
  }

  function show(p: Panel, id?: number, continuing = false) {
    if (
      !access.signedIn &&
      (p === "flag" || p === "ballot" || p === "invite" || p === "create")
    ) {
      dialogs.showDialog("signup");
      return;
    }
    if (isPage(p)) openPage(p, id);
    else dialogs.showDialog(p, id, continuing);
  }

  function front(
    t: Section = "Home",
    g = "",
    origin?: HTMLElement,
    mode: "push" | "replace" = "push",
  ) {
    if (!access.signedIn && accountRequired({ section: t })) {
      setPendingVisit({ section: t });
      dialogs.showDialog("signup");
      return;
    }
    clearNotice();
    const location = navigation.read() ?? view;
    const next = { section: t, g, readingEntry: location.readingEntry };
    if (t !== section || g !== filter || panel || page) {
      if (!panel && mode === "push")
        history.rememberPosition(location, "reading", origin);
      const entry = history.writeEntry(
        {
          section: t,
          g,
          dialog: false,
          fromEdition:
            mode === "replace" ? navigation.read()?.fromEdition : true,
        },
        !!panel || mode === "replace",
      );
      next.readingEntry = entry.readingEntry;
      if (origin && !panel)
        origins.current.set(entry.readingEntry, {
          key: location.readingEntry ?? 0,
          id: "reading",
        });
    }
    dialogs.close(false);
    setView(next);
    window.scrollTo(0, 0);
    if (panel === "help")
      requestAnimationFrame(() =>
        document.getElementById("home-filter")?.focus({ preventScroll: true }),
      );
  }

  function returnToFeed() {
    if (navigation.read()?.fromEdition) navigation.back();
    else {
      front();
      focusReading();
    }
  }

  function finishReply(anchor: string) {
    if (view.replyId === undefined) {
      requestAnimationFrame(() => focusAnchor(anchor));
      return;
    }
    // Publishing ends this jump. Replace just the comment target so Back
    // still reaches the quote that brought the reader here.
    const current = navigation.read() ?? reading;
    navigation.write(
      { ...current, replyId: undefined, localReply: undefined },
      true,
    );
    setView({
      ...reading,
      replyId: undefined,
      localReply: undefined,
      position: { anchor },
    });
  }

  function jump(id: number, groupId?: string) {
    // Drop the footer scroll anchor before the short form gives way to the feed.
    window.scrollTo(0, 0);
    const landing = groupId
      ? {
          section,
          g: filter,
          page: "group" as const,
          id: groupId,
          localSession: localSession("group", groupId),
          filedMotion: id,
        }
      : { section: "Home" as const, g: "", filedMotion: id };
    history.fileProposal(landing);
    setView(landing);
  }

  function revealVote(id: number) {
    clearNotice();
    dialogs.revealVote(id);
  }

  const href = useCallback(
    (page: Page, id?: number | string, target?: LinkTarget) =>
      navigation.href({
        section: "Home",
        g: "",
        page,
        id,
        ...target,
      }),
    [navigation],
  );

  return {
    section,
    context: navigationContext(reading),
    groupView: view.groupView,
    mapTarget: view.mapTarget,
    office: view.office,
    replyId: view.replyId,
    finishReply,
    officeVisit,
    href,
    filter,
    panel: panel ?? (editor ? ("create" as const) : null),
    page: readingPage,
    editor,
    focusDraft: pageFocus.focusDraft,
    selected,
    requestedBallot: dialogs.requestedBallot,
    show,
    reviewProposal: (field: HTMLTextAreaElement | null) => {
      pageFocus.rememberDraft(field);
      show("choose");
    },
    editProposal: (field: ProposalField) =>
      openPage("write", selected, { editField: field }),
    openPage,
    front,
    close: editor && !panel ? returnToFeed : dialogs.close,
    closeThen: dialogs.closeThen,
    say,
    notice,
    focusFeed,
    jump,
    groupOrigin: view.background === "group" ? view.id : undefined,
    resetDraftVisits: () => {
      pageFocus.rememberDraft(null);
      history.resetDraftVisits();
    },
    resumeProposal,
    entrance: motion,
    filedMotion: view.filedMotion,
    returnAnchor: position && "id" in position ? position.id : undefined,
    returnToFeed,
    resume: dialogs.resume,
    linkAuth: dialogs.linkAuth,
    directoryQuery: history.directoryQuery,
    updateDirectoryQuery: history.updateDirectoryQuery,
    search: history.search,
    updateSearch: history.updateSearch,
    pen: dialogs.pen,
    setPen: dialogs.setPen,

    panelFocus: dialogs.panelFocus,
    reveal: dialogs.reveal,
    revealVote,
  };
}
