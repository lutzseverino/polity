import { BallotDeadline } from "../RelativeTime";
import { MotionFolio } from "../Letterhead";
import { useMotionLabels } from "../useMotionLabels";
import type { ReactNode } from "react";
import { Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight } from "lucide-react";
import { AppText } from "@/components/app/AppText";
import { Seal } from "../Seal";
import { EditionBrand } from "../EditionBrand";
import type { Story } from "../../model/ballot";
import { EditionLink, type LinkNavigation } from "../EditionLink";

type SheetProps = Readonly<{
  group: string;
  heading?: ReactNode;
  children: ReactNode;
  filing?: { story: Story; nav: LinkNavigation };
}>;

// The register keeps its shape from a private draft to a binding decision.
// Only a filed motion has an identifying number and a link to a group.
export function MotionSheet({ group, heading, children, filing }: SheetProps) {
  const identity = group ? (
    <>
      <Seal name={group} mono />
      <span>
        {group} {filing && <ArrowRight aria-hidden="true" />}
      </span>
    </>
  ) : (
    <EditionBrand />
  );
  return (
    <div className="decision-sheet" data-print="sheet">
      <MotionFolio story={filing?.story} />
      {filing ? (
        <EditionLink
          className="decision-byline"
          nav={filing.nav}
          page="group"
          id={filing.story.groupId}
        >
          {identity}
        </EditionLink>
      ) : (
        <div className="decision-byline">{identity}</div>
      )}
      <AppText
        variant="edition"
        className="register-title"
        data-custom-heading={heading ? "" : undefined}
      >
        {heading ?? <Trans>Motion to adopt a rule</Trans>}
      </AppText>
      {children}
      <div className="register-foot">
        <span>
          <Trans>Polity · Motions</Trans>
        </span>
        <span aria-hidden="true">❦</span>
        <span>
          <Trans>Page 1 of 1</Trans>
        </span>
      </div>
    </div>
  );
}

type EntryProps = Readonly<{
  title: string;
  body?: string;
  author?: string;
  source?: string;
  headingId?: string;
  foldCase?: boolean;
  filedAt?: number;
}>;
export function MotionEntry({
  title,
  body,
  author,
  source,
  headingId,
  foldCase,
  filedAt,
}: EntryProps) {
  const { i18n } = useLingui();
  const date = filedAt === undefined ? undefined : new Date(filedAt);
  const reason = body?.trim();
  const explanation = reason && (
    <AppText variant="edition" as="p" className="register-case">
      {reason}
    </AppText>
  );
  return (
    <div className="register-entry">
      <AppText variant="edition" className="register-field">
        {author ? (
          <span>
            <Trans>
              Proposed by <b>{author}</b>
            </Trans>
          </span>
        ) : (
          <Trans>Proposed rule</Trans>
        )}
        {date && (
          <time dateTime={date.toISOString()}>
            <Trans>
              Filed{" "}
              {i18n.date(date, { dateStyle: "medium", timeStyle: "short" })}
            </Trans>
          </time>
        )}
      </AppText>
      <AppText
        as={headingId ? "h2" : "h3"}
        id={headingId}
        variant="edition"
        className="register-rule"
      >
        {title.trim()}
      </AppText>
      {foldCase && reason && (reason.length > 120 || reason.includes("\n")) ? (
        <details className="register-reason">
          <summary>
            <Trans>Statement in support</Trans>
          </summary>
          {explanation}
        </details>
      ) : (
        explanation
      )}
      {source && (
        <AppText variant="editionSource" as="small" className="register-source">
          <Trans>Borrowed from {source}</Trans>
        </AppText>
      )}
    </div>
  );
}

export function FiledMotion({
  story,
  nav,
}: {
  story: Story;
  nav: LinkNavigation;
}) {
  const open = story.status === "Open";
  const passed = story.status === "Passed";
  const { i18n } = useLingui();
  const cast = story.yes + story.no;
  const { title, turnout } = useMotionLabels().electorate(story);
  const headingId = open ? "filed-motion-heading" : "decision-heading";
  return (
    <article aria-labelledby={open ? "motion-file-label" : headingId}>
      <MotionSheet
        group={story.group}
        filing={{ story, nav }}
        heading={
          open ? (
            <span id="motion-file-label">
              <Trans>Motion before the group</Trans>
            </span>
          ) : (
            <Trans>Record of proceedings</Trans>
          )
        }
      >
        <MotionEntry
          headingId={headingId}
          author={story.author}
          filedAt={story.createdAt}
          title={story.title}
          body={story.body}
          source={story.source}
        />
        <div className="register-tally">
          <div>
            <span>
              <Trans>Aye</Trans>
            </span>
            <b>{i18n.number(story.yes)}</b>
          </div>
          <div>
            <span>
              <Trans>Nay</Trans>
            </span>
            <b>{i18n.number(story.no)}</b>
          </div>
          <AppText variant="edition" className="attendance">
            {turnout}
          </AppText>
        </div>
        <div className="register-finding">
          <div>
            <AppText variant="edition" className="register-field">
              {open ? (
                title
              ) : (
                <>
                  {title} · <Trans>Disposition</Trans>
                </>
              )}
            </AppText>
            <AppText variant="edition" className="decision-effect">
              {open ? (
                <Trans>
                  <BallotDeadline motion={story} /> ·{" "}
                  {i18n.number(story.seats - cast)} still to vote
                </Trans>
              ) : passed ? (
                <Trans>The motion carried. The group adopted the rule.</Trans>
              ) : (
                <Trans>The motion failed. The existing rules stand.</Trans>
              )}
            </AppText>
          </div>
          <strong
            className="decision-verdict"
            data-print="verdict"
            data-passed={passed}
            data-open={open}
          >
            {open ? (
              <Trans>Voting</Trans>
            ) : passed ? (
              <Trans>Passed</Trans>
            ) : (
              <Trans>Rejected</Trans>
            )}
          </strong>
        </div>
      </MotionSheet>
    </article>
  );
}
