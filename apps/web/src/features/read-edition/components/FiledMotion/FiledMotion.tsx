import { Trans, useLingui } from "@lingui/react/macro";
import { AppText } from "@/components/app/AppText";
import type { Story } from "../../model/ballot";
import { BallotDeadline } from "../BallotDeadline";
import type { LinkNavigation } from "../EditionLink";
import { MotionEntry } from "../MotionEntry";
import { MotionSheet } from "../MotionSheet";
import { useMotionLabels } from "../useMotionLabels";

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
