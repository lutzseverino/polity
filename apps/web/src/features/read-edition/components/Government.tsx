import { Charter } from "./Charter";
import { Trans, useLingui } from "@lingui/react/macro";
import { ArrowLeft, Feather } from "lucide-react";
import { Assembly, OfficeList } from "./Assembly";
import { BusinessLinks } from "./BusinessLinks";
import { Council } from "./Council";
import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import type { Story } from "../model/ballot";
import type { assemblyRoll, GroupCharter } from "../model/government";
import { ElectionNotice } from "./ElectionNotice";
import { OfficeElectionCandidacies } from "./OfficeElectionCandidacies";
import { PowerMap } from "./PowerMap";
import { officeId, findBranch } from "../model/institutions";
import { EditionLink, type LinkNavigation } from "./EditionLink";

import type { Edition } from "../hooks/useEdition";

export type RegisterNavigation = Pick<
  Edition,
  "councils" | "rememberCouncil"
> & {
  office?: string;
  officeVisit?: number;
  officeElectionCandidacies?: Edition["officeElectionCandidacies"];
};
type Business = {
  nav: LinkNavigation & Pick<Edition["nav"], "mapTarget">;
  stories: Story[];
  viewer: string;
};

export function Government({
  roll: { direct, citizens, voters },
  charter,
  group,
  nav,
  stories,
  viewer,
  groupId,
  member,
  pendingMembership,
  office,
  officeVisit,
  onPetition,
  petitionLabel,
  officeElectionCandidacies,
  councils,
  rememberCouncil,
}: RegisterNavigation &
  Business & {
    roll: ReturnType<typeof assemblyRoll>;
    charter?: GroupCharter;
    group: string;
    groupId: string;
    member: boolean;
    pendingMembership: boolean;
    petitionLabel?: string;
    onPetition?: () => void;
  }) {
  const { t } = useLingui();
  const institutions = charter?.institutions ?? [];
  const body = findBranch(institutions, nav.mapTarget, office);
  const assembly = nav.mapTarget === "assembly" && direct.length > 0;
  const charterPage = nav.mapTarget === "charter" && charter;
  if (!body && !assembly && !charterPage)
    return (
      <div className="public-register">
        <PowerMap
          nav={nav}
          groupId={groupId}
          bodies={institutions}
          voters={voters}
          citizens={citizens}
          charter={!!charter}
          viewer={member ? viewer : undefined}
        />
        {voters === undefined && !institutions.length && (
          <AppText variant="editionCaption" className="group-note">
            <Trans>This group hasn’t published its government yet.</Trans>
          </AppText>
        )}
      </div>
    );
  const ownSeat =
    member &&
    institutions.some(
      (body) =>
        body.kind === "council" &&
        body.offices.some((o) => o.holder === viewer),
    );
  function voterRights() {
    if (!member)
      return pendingMembership
        ? t`Your membership request is pending. You can post and reply while you wait.`
        : t`You’re a reader. Only eligible members can vote.`;
    if (ownSeat)
      return citizens
        ? t`You vote as a citizen and as a councillor.`
        : t`You hold a seat and can vote on council motions.`;
    if (citizens && onPetition)
      return t`You can vote on citizen motions and petition the council.`;
    if (citizens) return t`You can propose rules and vote as a citizen.`;
    if (direct.length) return t`You can propose rules and vote as a member.`;
    return onPetition
      ? t`You can petition the council. Only councillors vote.`
      : t`You’re a member. Each motion says who can vote.`;
  }
  const work =
    body?.kind === "council"
      ? stories.filter(
          (story) =>
            story.electorate === "office_holders" &&
            story.office === body.office,
        )
      : [];
  const key = [groupId, body?.name, officeVisit ?? "", viewer].join(":");
  return (
    <section
      className="public-register"
      id="government-detail"
      key={nav.mapTarget ?? body?.name}
    >
      <EditionLink
        nav={nav}
        page="group"
        groupView="government"
        id={groupId}
        className="back-to-map"
      >
        <ArrowLeft aria-hidden="true" /> <Trans>Government map</Trans>
      </EditionLink>
      {charterPage ? (
        <Charter charter={charterPage} group={group} />
      ) : assembly ? (
        <Assembly
          stories={direct}
          citizens={citizens}
          nav={nav}
          viewer={viewer}
          standing={voterRights()}
        />
      ) : (
        body && (
          <div className="branch">
            <AppText
              as="h3"
              variant="editionHeading"
              className="group-heading"
              tabIndex={-1}
            >
              {body.name}
            </AppText>
            {body.kind === "service" ? (
              <>
                <AppText variant="editionSummary" className="institution-remit">
                  {body.powers} {body.term}
                </AppText>
                <OfficeList institution={body} nav={nav} target={office} />
              </>
            ) : (
              <>
                {body.kind === "council" && body.election && (
                  <ElectionNotice election={body.election} guest={!member} />
                )}
                {officeElectionCandidacies &&
                  body.kind === "council" &&
                  body.election && (
                    <OfficeElectionCandidacies
                      key={viewer}
                      register={officeElectionCandidacies}
                      groupId={groupId}
                      election={body.election}
                      viewer={member ? viewer : ""}
                      incumbent={body.offices.some(
                        ({ holder }) => holder === viewer,
                      )}
                    />
                  )}
                <Council
                  institution={body}
                  target={office}
                  viewer={member ? viewer : ""}
                  stories={stories}
                  nav={nav}
                  place={councils[key]}
                  onChange={(place) =>
                    rememberCouncil(
                      key,
                      place,
                      officeId(body.offices[place.selected]),
                    )
                  }
                >
                  {body.kind === "council" && (
                    <>
                      {onPetition && body.petitions && (
                        <AppButton
                          id="petition-council"
                          className="outline petition"
                          aria-haspopup="dialog"
                          onClick={onPetition}
                        >
                          <Feather aria-hidden="true" />
                          {petitionLabel ?? <Trans>Petition the council</Trans>}
                        </AppButton>
                      )}
                      {work.length > 0 && (
                        <>
                          <AppText
                            as="h4"
                            className="council-business"
                            variant="editionSubheading"
                          >
                            <Trans>Council business</Trans>
                          </AppText>
                          <BusinessLinks
                            stories={work}
                            nav={nav}
                            viewer={viewer}
                          />
                        </>
                      )}
                    </>
                  )}
                </Council>
              </>
            )}
          </div>
        )
      )}
    </section>
  );
}
