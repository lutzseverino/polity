import { useMastheadMotion } from "../hooks/useMastheadMotion";
import { useSectionLabels } from "../hooks/useSectionLabels";
import { useNavigationHeight } from "../hooks/useNavigationHeight";
import { Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight, Bookmark, Search, CircleUserRound } from "lucide-react";

import { usePhoneLayout } from "../hooks/useEditionLayout";
import { EditionLink } from "./EditionLink";
import { Avatar } from "./Avatar";
import { MobileNavigation } from "./MobileNavigation";

import { AppButton as Button } from "@/components/app/AppButton";

import { EditionBrand } from "../edition/brand";
import type { Edition } from "../hooks/useEdition";
import { sections, isProposalPage } from "../model/navigation";

const editionDate = new Date();

export type MastheadModel = Pick<
  Edition,
  "showProfile" | "writePost" | "write" | "writingMode" | "draft" | "reason"
> & {
  nav: Pick<
    Edition["nav"],
    | "context"
    | "filter"
    | "page"
    | "show"
    | "href"
    | "canLink"
    | "openPage"
    | "front"
    | "refreshEdition"
    | "refreshing"
    | "refresh"
    | "panel"
  >;
  community: Pick<Edition["community"], "name">;
};
export function Masthead({
  edition,
  indexed,
}: {
  edition: MastheadModel;
  indexed?: boolean;
}) {
  const { t, i18n } = useLingui();
  const {
    context,
    filter,
    page,
    show,

    front,
    refreshEdition,
    refresh,
    panel,
  } = edition.nav;
  const { name } = edition.community;
  const selectedSection = context.active;
  const composing = isProposalPage(page) || page === "writer";
  const mobile = usePhoneLayout();
  const header = useNavigationHeight<HTMLDivElement>("--polity-header-height");
  const printEdition = useMastheadMotion(
    header,
    mobile,
    !!panel || composing,
    refresh,
  );
  const labels = useSectionLabels();
  const introduction = <Trans>Groups make their own rules.</Trans>;
  const showProfile = edition.showProfile;
  return (
    <div ref={header} className="edition-header">
      <header className="mast">
        {mobile && (
          <Button
            id="edition-profile"
            className="mobile-account"
            aria-label={
              name ? t`Your profile · ${name}` : t`Account · Log in or sign up`
            }
            aria-haspopup="dialog"
            onClick={() => showProfile("account")}
          >
            {name ? (
              <Avatar name={name} />
            ) : (
              <CircleUserRound aria-hidden="true" />
            )}
          </Button>
        )}
        <div className="mast-logo">
          <Button
            id="home"
            aria-busy={edition.nav.refreshing || undefined}
            aria-label={
              mobile && composing ? t`Home` : t`Polity home, refresh edition`
            }
            onClick={
              mobile && composing
                ? () => front()
                : () => {
                    printEdition();
                    refreshEdition();
                  }
            }
          >
            <EditionBrand printing />
          </Button>
        </div>
        {mobile && (
          <div className="press-hint" aria-hidden="true">
            <span>
              <Trans>Pull to refresh</Trans>
            </span>
            <span>
              <Trans>Release to refresh</Trans>
            </span>
          </div>
        )}
        <div className="edition-details">
          <time>
            {i18n.date(editionDate, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </time>
          <span>{introduction}</span>
        </div>
        <div className="auth">
          <Button
            className="edition-search"
            data-search-opener=""
            aria-label={t`Search motions, groups and posts`}
            aria-haspopup="dialog"
            onClick={() => show("search")}
          >
            <Search aria-hidden="true" />
          </Button>
          {mobile ? null : name ? (
            <Button
              id="edition-profile"
              className="outline"
              aria-haspopup="dialog"
              onClick={() => showProfile("account")}
            >
              <Avatar name={name} />
              <span>{name}</span>
            </Button>
          ) : (
            <>
              <Button
                aria-haspopup="dialog"
                onClick={() => showProfile("login")}
              >
                <Trans>Log in</Trans>
              </Button>
              <Button
                className="outline"
                aria-haspopup="dialog"
                onClick={() => showProfile("signup")}
              >
                <Trans>Sign up</Trans>
              </Button>
            </>
          )}
        </div>
      </header>
      {indexed ? null : mobile ? (
        !composing && (
          <MobileNavigation
            nav={edition.nav}
            labels={labels}
            onCreate={() => {
              if (
                edition.writingMode === "motion" &&
                (edition.draft || edition.reason)
              )
                edition.write();
              else edition.writePost();
            }}
          />
        )
      ) : (
        <div
          className="toolbar"
          role="region"
          aria-label={t`Edition navigation`}
        >
          <nav aria-label={t`Sections`}>
            {sections.map((item) => (
              <Button
                key={item}
                id={`masthead-${item.replaceAll(" ", "-")}`}
                className={"nav-" + item.split(" ")[0].toLowerCase()}
                aria-label={labels[item]}
                aria-current={
                  selectedSection === item
                    ? page || filter
                      ? "location"
                      : "page"
                    : undefined
                }
                onClick={(event) => front(item, "", event.currentTarget)}
              >
                {item === "Saved" ? (
                  <>
                    <Bookmark />
                    <span>{labels[item]}</span>
                  </>
                ) : (
                  labels[item]
                )}
              </Button>
            ))}
            <EditionLink
              nav={edition.nav}
              page="groups"
              aria-current={
                page === "groups"
                  ? "page"
                  : selectedSection === "Groups"
                    ? "location"
                    : undefined
              }
            >
              <Trans>All groups</Trans>
            </EditionLink>
          </nav>
          <div className="tools">
            <div className="how" role="region" aria-label={t`About Polity`}>
              <span>{introduction}</span>
              <Button onClick={() => show("help")}>
                <Trans>How it works</Trans> <ArrowRight />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
