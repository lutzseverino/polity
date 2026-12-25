import { editionSearch, readEditionLocation } from "./-edition-location";
import { Trans } from "@lingui/react/macro";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppPageLayout } from "@/components/app/AppPageLayout";
import { AppLinkButton } from "@/components/app/AppLinkButton";
import {
  ExtraEdition,
  type EditionLocation,
  type EditionNavigation,
} from "@/features/read-edition";

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    publicLayout?: "edition";
  }
}

export const Route = createFileRoute("/extra")({
  staticData: { publicLayout: "edition" },
  validateSearch: (search): { edition?: "communities" | "friends" } =>
    search.edition === "communities" || search.edition === "friends"
      ? { edition: search.edition }
      : {},
  component: ExtraRoute,
});

declare module "@tanstack/react-router" {
  interface HistoryState {
    edition?: EditionLocation;
  }
}
function ExtraRoute() {
  const router = useRouter();
  const { history } = router;
  const { isAuthenticated } = Route.useRouteContext();
  const { edition: sample } = Route.useSearch();
  // Back/forward cache restores the whole React tree, including private
  // demo state. Treat that return as a new visit just like a fresh load.
  const [visit, setVisit] = useState(0);
  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) setVisit((current) => current + 1);
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const navigation = useMemo<EditionNavigation>(() => {
    function href(edition: EditionLocation) {
      const search = new URLSearchParams(editionSearch(edition));
      if (sample) search.set("edition", sample);
      return search.size ? "/extra?" + search.toString() : "/extra";
    }
    return {
      read: () =>
        history.location.state.edition ??
        readEditionLocation(history.location.search),
      href,
      go: (delta) => history.go(delta),
      write: (edition, replace) => {
        // The edition owns focus and scrolling between group sections.
        // A router-level reset would undo an office jump on the next frame.
        if (edition.page === "group" && !edition.dialog) {
          void router.navigate({
            href: href(edition),
            replace,
            state: { edition },
            resetScroll: false,
          });
        } else if (replace)
          history.replace(href(edition), {
            ...history.location.state,
            edition,
          });
        else history.push(href(edition), { edition });
      },
      back: () => history.back(),
      guardExit: (message) =>
        history.block({
          enableBeforeUnload: false,
          blockerFn: ({ nextLocation }) => {
            const destination = new URLSearchParams(nextLocation.search);
            const stays =
              nextLocation.pathname === "/extra" &&
              destination.get("edition") === (sample ?? null);
            return !stays && !window.confirm(message);
          },
        }),
      listen: (restore) =>
        history.subscribe(({ location, action }) => {
          if (
            location.pathname !== "/extra" ||
            action.type === "PUSH" ||
            action.type === "REPLACE"
          )
            return;
          restore(
            location.state.edition ?? readEditionLocation(location.search),
          );
        }),
    };
  }, [history, router, sample]);
  return (
    <AppPageLayout measure="wide">
      <ExtraEdition
        key={`${sample ?? "default"}-${visit}`}
        includeCommunities={sample !== "friends"}
        navigation={navigation}
        accountLink={
          isAuthenticated ? (
            <AppLinkButton
              className="edition-link"
              variant="link"
              to="/polities"
            >
              <Trans>Open my groups</Trans>
            </AppLinkButton>
          ) : (
            <AppLinkButton
              className="edition-link"
              variant="link"
              to="/sign-in"
            >
              <Trans>Sign in to Polity</Trans>
            </AppLinkButton>
          )
        }
      />
    </AppPageLayout>
  );
}
