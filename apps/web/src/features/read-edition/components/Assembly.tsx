import { Trans } from "@lingui/react/macro";
import { ArrowRight } from "lucide-react";
import { AppText } from "@/components/app/AppText";
import {
  officeId,
  type Institution,
  type PublicOffice,
} from "../model/institutions";
import { EditionLink, type LinkNavigation } from "./EditionLink";
import { Avatar } from "./Avatar";

import { BusinessLinks, type BusinessLinksProps } from "./BusinessLinks";

function Writing({
  office,
  nav,
}: {
  office: PublicOffice;
  nav: LinkNavigation;
}) {
  if (!office.writerId || !nav.canLink("author", office.writerId)) return null;
  return (
    <EditionLink
      nav={nav}
      page="author"
      id={office.writerId}
      anchorId={`officer-writing-${office.writerId}`}
      className="officer-writing"
    >
      <Trans>Read {office.holder}’s writing</Trans>{" "}
      <ArrowRight aria-hidden="true" />
    </EditionLink>
  );
}

export function OfficeList({
  institution,
  nav,
  target,
}: {
  institution: Institution;
  nav: LinkNavigation;
  target?: string;
}) {
  return (
    <dl
      className={
        institution.kind === "service"
          ? "office-roll duty-roster"
          : "office-roll"
      }
    >
      {institution.offices.map((office, index) => (
        <div key={index}>
          <AppText
            as="dt"
            variant="edition"
            id={`office-${officeId(office)}`}
            aria-current={officeId(office) === target || undefined}
            tabIndex={-1}
          >
            <Avatar name={office.holder} />
            {office.holder} · {office.role}
          </AppText>
          <AppText as="dd" variant="edition">
            {office.remit}
            <Writing office={office} nav={nav} />
          </AppText>
        </div>
      ))}
    </dl>
  );
}

export function Assembly({
  nav,
  viewer,
  stories,
  citizens,
  standing,
}: BusinessLinksProps & { citizens: boolean; standing: string }) {
  return (
    <div className="assembly-page">
      <AppText
        as="h3"
        variant="editionHeading"
        className="group-heading"
        tabIndex={-1}
      >
        {citizens ? <Trans>Citizens</Trans> : <Trans>Members</Trans>}
      </AppText>
      <AppText variant="editionSummary" className="institution-remit">
        {citizens ? (
          <Trans>
            Every eligible citizen has one vote on public rules. You don’t need
            to hold office.
          </Trans>
        ) : (
          <Trans>
            Members propose rules and vote directly. Each member has one vote.
          </Trans>
        )}
      </AppText>
      <AppText variant="editionCaption" className="group-note">
        {standing}
      </AppText>
      <AppText as="h4" className="council-business" variant="editionSubheading">
        {citizens ? <Trans>Citizen votes</Trans> : <Trans>Member votes</Trans>}
      </AppText>
      <BusinessLinks stories={stories} nav={nav} viewer={viewer} />
    </div>
  );
}
