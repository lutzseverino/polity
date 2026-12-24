import { Plural, Trans } from "@lingui/react/macro";
import { ArrowRight } from "lucide-react";
import { AppText } from "@/components/app/AppText";
import type { Story } from "../../model/ballot";
import type { assemblyRoll, GroupCharter } from "../../model/government";
import { shouldShowPowerMap, branchId } from "../../model/institutions";
import { EditionLink, type LinkNavigation } from "../EditionLink";
import { CivicMark } from "../CivicMark";

export type GroupPowerProps = {
  story: Pick<Story, "group" | "groupId">;
  nav: LinkNavigation;
  charter?: GroupCharter;
  roll: Pick<ReturnType<typeof assemblyRoll>, "citizens" | "voters">;
  inline: boolean;
};

export function GroupPower({
  story,
  nav,
  charter,
  roll: { voters, citizens },
  inline,
}: GroupPowerProps) {
  const bodies = charter?.institutions ?? [];
  const seats = bodies.reduce((sum, body) => sum + body.offices.length, 0);
  const elected = bodies.length > 0 && bodies.every((body) => body.elected);
  return (
    <div>
      {(seats > 0 || voters !== undefined) && (
        <AppText as="h3" variant="editionHeading" className="group-heading">
          {shouldShowPowerMap(bodies) ? (
            <Trans>Who decides</Trans>
          ) : (
            <Trans>Who does what</Trans>
          )}
        </AppText>
      )}
      {voters !== undefined && (
        <AppText variant="edition" className="roll-summary">
          <strong>
            {citizens ? (
              <Plural value={voters} one="# citizen" other="# citizens" />
            ) : (
              <Plural value={voters} one="# member" other="# members" />
            )}
          </strong>{" "}
          {elected ? (
            <Plural
              value={voters}
              one="votes on rules and elects representatives."
              other="vote on rules and elect representatives."
            />
          ) : (
            <Plural
              value={voters}
              one="votes on rules."
              other="vote on rules. One vote each."
            />
          )}
        </AppText>
      )}
      {!inline &&
        bodies.map((body) => (
          <EditionLink
            key={body.name}
            nav={nav}
            page="group"
            groupView="government"
            id={story.groupId}
            mapTarget={branchId(body)}
            className="branch-summary"
            anchorId={`inspect-${branchId(body)}`}
          >
            <CivicMark kind={body.kind} />
            <span>
              <strong>{body.name}</strong>{" "}
              {body.elected?.responsibility ?? body.term}
            </span>
          </EditionLink>
        ))}
      <EditionLink
        nav={nav}
        className="meet-government"
        page="group"
        id={story.groupId}
        groupView="government"
        anchorId="inspect-government"
      >
        {seats ? (
          <Plural
            value={seats}
            one="Explore government · # position"
            other="Explore government · # positions"
          />
        ) : (
          <Trans>Explore government</Trans>
        )}
        <ArrowRight aria-hidden="true" />
      </EditionLink>
    </div>
  );
}
