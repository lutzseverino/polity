import { BallotDeadline } from "./BallotDeadline";
import { memo, useEffect, useState, type ReactNode } from "react";
import { useLingui } from "@lingui/react/macro";
import type { Edition } from "../hooks/useEdition";
import { DialogBoundary } from "./DialogBoundary";
import { EditionDialog } from "./EditionDialog";
import { useHeadings } from "./headings";
import {
  AppDialog,
  AppDialogTitle,
  AppDialogDescription,
  AppDialogContent,
} from "@/components/app/AppDialog";

type Props = { edition: Edition; accountLink?: ReactNode };

// Navigation closes immediately. Keep the last rendered contents intact while
// Base UI reverses the transition, even if a different story is already open.
const Surface = memo(
  function Surface({ edition, accountLink }: Props) {
    const { t } = useLingui();
    const { panel, panelFocus } = edition.nav;
    const { titles } = useHeadings(edition);
    if (!panel) return null;
    const description = (
      <AppDialogDescription>
        {panel === "login" && accountLink && edition.community.usesDemoProfiles
          ? t`Continue to your groups or try a demo profile below.`
          : titles[panel][1]}
      </AppDialogDescription>
    );
    return (
      <AppDialogContent
        data-edition="extra"
        data-panel={panel}
        className={
          panel === "create"
            ? "s-dialog paper creation"
            : panel === "filing"
              ? "s-dialog paper filing"
              : "s-dialog"
        }
        finalFocus={false}
        initialFocus={() =>
          panelFocus.current?.querySelector<HTMLElement>("textarea:focus") ??
          panelFocus.current?.querySelector<HTMLElement>("[data-first]") ??
          panelFocus.current
            ?.closest('[role="dialog"]')
            ?.querySelector<HTMLElement>('[data-slot="dialog-title"]') ??
          undefined
        }
      >
        <header
          className={
            panel === "create" || panel === "filing" ? "sr-only" : undefined
          }
        >
          <AppDialogTitle tabIndex={-1}>
            {titles[panel][0]}{" "}
            {panel === "ballot" &&
              edition.current.status === "Open" &&
              (edition.current.closesAt !== undefined ||
                edition.current.closes) && (
                <span className="ballot-deadline">
                  <BallotDeadline motion={edition.current} />
                </span>
              )}
          </AppDialogTitle>
          {panel !== "ballot" && description}
        </header>
        <div ref={panelFocus} className="inside">
          <EditionDialog
            view={panel}
            ballotInstructions={panel === "ballot" ? description : undefined}
            accountLink={accountLink}
            edition={edition}
          />
        </div>
      </AppDialogContent>
    );
  },
  (_previous, next) => next.edition.nav.panel === null,
);

export function EditionOverlay({ edition, accountLink }: Props) {
  const { t } = useLingui();
  const { panel, close, closeThen, say } = edition.nav;
  const [present, setPresent] = useState(false);
  useEffect(() => {
    if (panel) setPresent(true);
  }, [panel]);
  // Keep the empty root ready for keyboard input when the composer opens.
  // Unmount the portal contents once their exit animation finishes.
  const [attempt, setAttempt] = useState(0);
  return (
    <DialogBoundary
      key={attempt}
      onFailure={() => {
        setPresent(false);
        closeThen(() => {
          setAttempt((n) => n + 1);
          say(t`We couldn’t open that panel. Your drafts are still here.`);
        });
      }}
    >
      <AppDialog
        open={panel !== null}
        onOpenChange={(open) => {
          if (!open && panel) close();
        }}
        onOpenChangeComplete={(open) => {
          if (!open && !panel) setPresent(false);
        }}
      >
        {(panel || present) && (
          <Surface edition={edition} accountLink={accountLink} />
        )}
      </AppDialog>
    </DialogBoundary>
  );
}
