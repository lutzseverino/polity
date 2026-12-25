import { useSectionLabels } from "../hooks/useSectionLabels";
import { findBranch } from "../model/institutions";
import { EditionBrand } from "./EditionBrand";
import { EditionLink } from "./EditionLink";
import { editionIcon } from "../edition/wordmark";
import { useEditionIndex } from "../hooks/useEditionLayout";
import { EditionIndex } from "./EditionIndex";
import { PageNavigation } from "./PageNavigation";
import { EditionOverlay } from "./EditionOverlay";
import { AvatarSources } from "./avatarSources";
import { demoAvatars } from "../model/demoAvatars";
import { demoEdition } from "../model/demoEdition";
import type { EditionData, CommunityService } from "../model/community";
import { useReadingMotion } from "../hooks/useReadingMotion";
import { useEffect, useState, useRef, type ReactNode } from "react";
import { AppButton as Button } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import { Trans, useLingui } from "@lingui/react/macro";
import { X, ArrowUp, BadgeCheck } from "lucide-react";

import { type EditionNavigation } from "../model/navigation";
import { useEdition } from "../hooks/useEdition";
import { useEditionScope, useReadingLayout } from "../hooks/useEditionScope";
import { useHeadings } from "./headings";

import "./edition.css";
import "../fonts/type.css";
import "@polity/design/extra.css";
import { Masthead } from "./Masthead";
import { EditionRail } from "./EditionRail";
import { EditionFeed } from "./EditionFeed";
import { PageUnderSheet } from "./PageUnderSheet";
import { EditionDestination } from "./EditionDestination";
import { ReaderComparisons } from "./Proceedings";

type EditionProps = {
  navigation: EditionNavigation;
  accountLink?: ReactNode;
  includeCommunities?: boolean;
};

export function ExtraEdition({ includeCommunities, ...props }: EditionProps) {
  const [initial] = useState(() => demoEdition(includeCommunities));
  return (
    <AvatarSources value={demoAvatars(includeCommunities)}>
      <LoadedEdition {...props} initial={initial} />
    </AvatarSources>
  );
}

export function LoadedEdition({
  navigation,
  accountLink,
  service,
  initial,
}: EditionProps & { initial: EditionData; service?: CommunityService }) {
  useEditionScope();
  const edition = useEdition(navigation, initial, service);
  const indexed = useEditionIndex();
  const readingScope = useRef<HTMLDivElement>(null);
  const { syncStatus, retry } = edition.community;
  const { panel, page, say, notice } = edition.nav;
  const { t } = useLingui();
  const { undo, dismissUndo } = edition.community;
  const storyNav =
    ((page === "story" || page === "reply") && !edition.invalidStory) ||
    (page === "post" && !!edition.selectedPost);
  useReadingLayout(page ? "detail" : "feed");
  useReadingMotion(readingScope, edition.nav.entrance);
  const { pageHeading } = useHeadings(edition);
  useEffect(() => {
    if (panel === "create" && undo) dismissUndo();
  }, [panel, undo, dismissUndo]);
  const sectionLabels = useSectionLabels();
  const screenTitle = page
    ? pageHeading(page)
    : (edition.community.stories.find((s) => s.groupId === edition.nav.filter)
        ?.group ?? sectionLabels[edition.nav.section]);
  function governmentTitle() {
    const { mapTarget, office } = edition.nav;
    if (mapTarget === "charter") return t`Group charter`;
    if (mapTarget === "assembly") return t`Voting rights`;
    const bodies =
      edition.community.charters?.[edition.current.groupId]?.institutions;
    return findBranch(bodies ?? [], mapTarget, office)?.name ?? t`Government`;
  }
  const caption =
    page === "group"
      ? {
          votes: t`Votes`,
          record: t`Record`,
          government: governmentTitle(),
          feed: t`For you`,
        }[edition.nav.groupView ?? "feed"]
      : undefined;
  const title = caption ? `${caption} · ${screenTitle}` : screenTitle;
  useEffect(() => {
    const previous = document.title;
    document.title = title + " · Polity";
    return () => {
      document.title = previous;
    };
  }, [title]);
  function finishUndo(restore: boolean) {
    if (!undo) return;
    if (restore) undo.restore();
    dismissUndo();
    if (restore) say(t`Restored`);
    requestAnimationFrame(() => {
      const target =
        (restore ? undo.target() : null) ?? document.getElementById("reading");
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "nearest" });
    });
  }
  const paper = (
    <div
      className="paper"
      data-edition="extra"
      data-undo={(undo && !panel) || undefined}
      onFocusCapture={(event) => {
        event.currentTarget.toggleAttribute(
          "data-writing",
          !!event.target.closest(".story-letter, .backchat-edit"),
        );
      }}
      onBlurCapture={(event) =>
        event.currentTarget.removeAttribute("data-writing")
      }
    >
      <link rel="icon" type="image/svg+xml" href={editionIcon} />
      <a
        className="skip"
        inert={!!panel}
        href="#reading"
        onClick={(event) => {
          // Keep the address of the open article when skipping the masthead.
          const main = document.getElementById("reading");
          if (main) {
            event.preventDefault();
            main.focus({ preventScroll: true });
            main.scrollIntoView({ block: "start" });
          }
        }}
      >
        <Trans>Skip to content</Trans>
      </a>
      <div
        inert={!!panel}
        ref={readingScope}
        className={indexed ? "sheet indexed" : "sheet"}
      >
        <Masthead edition={edition} indexed={indexed} />
        <PageUnderSheet edition={edition}>
          {indexed && <EditionIndex edition={edition} />}
        </PageUnderSheet>
        {syncStatus === "failed" && (
          <div role="alert" className="sync-error">
            <Trans>
              Changes are only in this tab. Try saving again before leaving.
            </Trans>
            <Button onClick={() => void retry()}>
              <Trans>Retry save</Trans>
            </Button>
          </div>
        )}
        {syncStatus === "saving" && (
          <span className="sr-only" role="status">
            <Trans>Saving changes…</Trans>
          </span>
        )}
        <PageUnderSheet edition={edition}>
          <EditionFeed
            edition={edition}
            rail={<EditionRail edition={edition} />}
          />
          {page && (
            <main
              className="destination"
              data-page={page}
              data-restored={edition.nav.entrance?.returning ? "" : undefined}
              data-print-page=""
              id="reading"
              tabIndex={-1}
            >
              {!storyNav && (
                <AppText as="h1" variant="edition" className="sr-only">
                  {pageHeading(page)}
                </AppText>
              )}
              <PageNavigation edition={edition} discussion={storyNav} />
              <EditionDestination view={page} edition={edition} />
            </main>
          )}
          <footer className="endpaper">
            <div className="imprint">
              <EditionBrand />
              {!service && (
                <AppText variant="editionNote" as="small">
                  <Trans>Demo edition · Changes reset on reload</Trans>
                </AppText>
              )}
            </div>
            <nav aria-label={t`Edition links`}>
              <EditionLink
                nav={edition.nav}
                page="groups"
                anchorId="foot-groups"
              >
                <Trans>All groups</Trans>
              </EditionLink>
              {accountLink}
            </nav>
            <Button
              onClick={() => {
                window.scrollTo(0, 0);
                document.getElementById("home")?.focus();
              }}
            >
              <Trans>Back to top</Trans> <ArrowUp />
            </Button>
          </footer>
        </PageUnderSheet>
      </div>
      <div
        role="status"
        aria-atomic="true"
        data-welcome={notice?.display === "welcome" || undefined}
        className={
          notice?.display === "announce"
            ? "sr-only"
            : "toast" + (notice && !panel && !undo ? " on" : "")
        }
      >
        {notice?.display === "welcome" && <BadgeCheck aria-hidden="true" />}
        {notice?.message}
      </div>
      {undo && !panel && (
        <div className="undo" role="status">
          {undo.message}
          <Button onClick={() => finishUndo(true)}>
            <Trans>Undo</Trans>
          </Button>
          <Button aria-label={t`Dismiss`} onClick={() => finishUndo(false)}>
            <X />
          </Button>
        </div>
      )}
      <EditionOverlay edition={edition} accountLink={accountLink} />
    </div>
  );
  return <ReaderComparisons>{paper}</ReaderComparisons>;
}
