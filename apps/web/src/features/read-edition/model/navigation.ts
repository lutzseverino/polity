export const homeSections = [
  "Home",
  "Motions",
  "Open votes",
  "Results",
  "Posts",
  "Articles",
] as const;
export const sections = ["Home", "Following", "Saved"] as const;
export type HomeFilter = (typeof homeSections)[number];
export type NavigationSection = (typeof sections)[number];
export type Section = NavigationSection | HomeFilter;
export function mainSection(section: Section): NavigationSection {
  return section === "Following" || section === "Saved" ? section : "Home";
}

type SocialPage =
  "decision" | "backchat" | "post" | "writer" | "author" | "desk" | "groups";
export type Dialog =
  | "filing"
  | "flag"
  | "create"
  | "invite"
  | "edition"
  | "discard"
  | "help"
  | "login"
  | "signup"
  | "join"
  | "account"
  | "search"
  | "switchPost"
  | "replace"
  | "discardDraft"
  | "ballot";
// Forward order. A proposal can skip steps or reopen at its poll or receipt.
const proposalPages = [
  "write",
  "choose",
  "poll",
  "count",
  "receipt",
  "publish",
] as const;
export type ProposalPage = (typeof proposalPages)[number];
const workflows = [...proposalPages, "story", "reply", "group"] as const;
export function isProposalPage(page?: Page): page is ProposalPage {
  return proposalPages.some((step) => step === page);
}
type WorkflowPage = (typeof workflows)[number];
export type Panel = Dialog | WorkflowPage;
export type Page = SocialPage | WorkflowPage;
export function isPage(p: Panel): p is WorkflowPage {
  return workflows.some((step) => step === p);
}
export type Editor = "write" | "writer";
export function isEditor(page?: Page): page is Editor {
  return page === "write" || page === "writer";
}
export type GroupView = "votes" | "record" | "government";
export type EditionLocation = {
  groupView?: GroupView;
  // The branch is public. Only a visit from the map can pop back to it.
  fromMap?: boolean;
  mapTarget?: string;
  postView?: "replies" | "reply";
  office?: string;
  // Retain the reader's place under an editor without storing any draft text.
  background?: Page;
  draftOrigin?: { depth: number; replaceGroup: boolean };
  section: Section;
  g: string;
  dialog?: boolean;
  searchEntry?: number;
  readingEntry?: number;
  previousPage?: Page;
  replyId?: number;
  // Session-only references travel in history state, never the public URL.
  localSession?: string;
  localReply?: boolean;
  readingGroup?: number | string;
  filedMotion?: number;
  proposalTrail?: ProposalPage[];
  proposalDialog?: "invite" | "login" | "signup";
  page?: Page;
  id?: number | string;
  fromEdition?: boolean;
};

// All three navigation layouts should mark the same section while reading.
export function navigationContext({
  page,
  section,
  id,
  readingGroup,
  background,
}: EditionLocation) {
  const group = page === "group" || background === "group" ? id : readingGroup;
  const active =
    page === "groups" || page === "group" || group !== undefined
      ? "Groups"
      : page === "desk"
        ? undefined
        : mainSection(section);
  return { active, group } as const;
}

export type LinkTarget = Pick<
  EditionLocation,
  "groupView" | "mapTarget" | "office" | "replyId" | "postView" | "localReply"
>;

export type EditionNavigation = {
  guardExit?: (message: string) => () => void;
  read: () => EditionLocation | undefined;
  href: (location: EditionLocation) => string;
  write: (location: EditionLocation, replace: boolean) => void;
  back: () => void;
  go: (delta: number) => void;
  listen: (restore: (location: EditionLocation) => void) => () => void;
};

// Step links revisit a prior proposal screen. When opened from the masthead,
// a saved poll has no prior steps, so editing begins a fresh sequence.
export function proposalTransition(
  page: Page | undefined,
  target: Page,
  panel: Dialog | null,
  location?: EditionLocation,
) {
  if (!isProposalPage(page) || !isProposalPage(target) || panel === "search")
    return {};
  const prior = location?.page === page ? location.proposalTrail : undefined;
  const steps = [...(prior ?? []), page];
  const previous = steps.indexOf(target);
  if (previous !== -1)
    return { back: steps.length - 1 - previous + (panel ? 1 : 0) };
  return proposalPages.indexOf(target) > proposalPages.indexOf(page)
    ? { trail: steps }
    : {};
}

// A history entry can outlive a sign-in, draft or tally. Resolve it once so
// the page, its accessible name and its document title always agree.
export type ProposalAccess = {
  hasDraft: boolean;
  hasTally: boolean;
  signedIn: boolean;
};
export function accountRequired({
  page,
  section,
}: Pick<EditionLocation, "page" | "section">) {
  return (
    page === "desk" ||
    page === "writer" ||
    isProposalPage(page) ||
    (!page && (section === "Saved" || section === "Following"))
  );
}

export function restorePage(
  page: Page | undefined,
  access: ProposalAccess,
): Page | undefined {
  if (!isProposalPage(page)) return page;
  if (!access.hasDraft) return "write";
  if (page === "receipt" && !access.hasTally) return "poll";
  if (page === "publish" && !access.signedIn) return "choose";
  return page;
}
