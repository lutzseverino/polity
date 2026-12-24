import { Trans, useLingui } from "@lingui/react/macro";
import { AppText } from "@/components/app/AppText";
import type { governmentRecord } from "../model/government";
import { officeId } from "../model/institutions";
import { EditionLink } from "./EditionLink";
import { GroupPower, type GroupPowerProps } from "./GroupPower";
import { Insignia } from "./Insignia";
import { RelativeTime } from "./RelativeTime";

type Props = GroupPowerProps & {
  latest: ReturnType<typeof governmentRecord>["latest"];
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

export function GroupContext(props: Props) {
  const { nav, latest, inline, member } = props;
  return (
    <div className="group-column government" data-print="column">
      {!inline && <GroupPower {...props} />}
      <section aria-labelledby="public-floor">
        <AppText
          as="h3"
          variant="editionHeading"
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
