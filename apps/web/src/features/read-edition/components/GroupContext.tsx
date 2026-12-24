import { Plural, Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight } from "lucide-react";
import { AppText } from "@/components/app/AppText";
import type { Story } from "../model/ballot";
import type {
  assemblyRoll,
  GroupCharter,
  governmentRecord,
} from "../model/government";
import { officeId, shouldShowPowerMap, branchId } from "../model/institutions";

import { EditionLink, type LinkNavigation } from "./EditionLink";
import { CivicMark } from "./CivicMark";
import { Insignia } from "./Insignia";
import { RelativeTime } from "./RelativeTime";

type Props = {
  story: Pick<Story, "group" | "groupId">;
  nav: LinkNavigation;
  charter?: GroupCharter;
  roll: Pick<ReturnType<typeof assemblyRoll>, "citizens" | "voters">;
  latest: ReturnType<typeof governmentRecord>["latest"];
  inline: boolean;
  member: boolean;
};

export function OfficeHolders({
  charter,
  nav,
  story,
}: Pick<Props, "charter" | "nav" | "story">) {
  const { t } = useLingui();
  const offices =
    charter?.institutions?.flatMap((body) =>
      body.offices.filter(
        (office) => office.featured || body.kind === "service",
      ),
    ) ?? [];
  if (!offices.length) return null;
  return (
    <nav className="office-holders" aria-label={t`Featured offices`}>
      {offices.map((office) => (
        <EditionLink
          key={officeId(office)}
          nav={nav}
          page="group"
          groupView="government"
          id={story.groupId}
          office={officeId(office)}
          anchorId={`jump-${officeId(office)}`}
          className="group-office-link"
        >
          <Insignia mark={office.insignia} />
          <span>
            <strong>{office.holder}</strong> <span>{office.role}</span>
          </span>
        </EditionLink>
      ))}
    </nav>
  );
}

export function GroupPower({
  story,
  nav,
  charter,
  roll: { voters, citizens },
  inline,
}: Omit<Props, "latest" | "member">) {
  const bodies = charter?.institutions ?? [];
  const seats = bodies.reduce((sum, body) => sum + body.offices.length, 0);
  const elected = bodies.length > 0 && bodies.every((body) => body.elected);
  return (
    <div>
      {(seats > 0 || voters !== undefined) && (
        <AppText as="h3" variant="edition" className="group-heading">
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

export function GroupContext(props: Props) {
  const { nav, latest, inline, member } = props;
  return (
    <div className="group-column government" data-print="column">
      {!inline && <GroupPower {...props} />}
      <section aria-labelledby="public-floor">
        <AppText
          as="h3"
          variant="edition"
          className="group-heading"
          id="public-floor"
          tabIndex={-1}
        >
          <Trans>Public gallery</Trans>
        </AppText>
        {latest && (
          <EditionLink
            className="group-quote"
            nav={nav}
            page="reply"
            id={latest.story.id}
            replyId={latest.reply.id}
            anchorId="latest-debate"
          >
            <span>“{latest.reply.text}”</span>
            <span>
              {latest.reply.author} · <Trans>Motion № {latest.story.id}</Trans>{" "}
              · <RelativeTime createdAt={latest.reply.createdAt} />
            </span>
          </EditionLink>
        )}
        <AppText variant="editionCaption" className="group-note">
          {member ? (
            <Trans>
              As a member, you can propose rules. Look for an open ballot on
              motions where you can vote.
            </Trans>
          ) : (
            <Trans>
              Anyone with an account can reply. Members can propose rules. Each
              motion says who can vote.
            </Trans>
          )}
        </AppText>
      </section>
    </div>
  );
}
