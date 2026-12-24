import { memo, type ReactNode } from "react";
import type { Edition } from "../hooks/useEdition";

// Panels and their drafts live in the edition, so opening one, and then every
// letter typed there, would render the whole feed again underneath. Nobody can
// reach that page meanwhile. Hold it until its own contents change or the
// panel closes, which always brings it up to date.
export const PageUnderSheet = memo(
  function PageUnderSheet({
    children,
  }: {
    edition: Edition;
    children: ReactNode;
  }) {
    return children;
  },
  ({ edition: before }, { edition: after }) =>
    after.nav.panel !== null &&
    (["readingDepth", "flags", "councils"] as const).every(
      (key) => before[key] === after[key],
    ) &&
    (
      [
        "page",
        "selected",
        "section",
        "filter",
        "groupView",
        "office",
        "refreshing",
      ] as const
    ).every((key) => before.nav[key] === after.nav[key]) &&
    (
      [
        "stories",
        "posts",
        "profiles",
        "charters",
        "name",
        "syncStatus",
      ] as const
    ).every((key) => before.community[key] === after.community[key]),
);
