import { Trans } from "@lingui/react/macro";
import { ArrowRight } from "lucide-react";
import { AppText } from "@/components/app/AppText";
import { type Story, isElector } from "../../model/ballot";
import { EditionLink, type LinkNavigation } from "../EditionLink";
import { BallotDeadline } from "../BallotDeadline";
import { useMotionLabels } from "../useMotionLabels";

export type BusinessLinksProps = {
  nav: LinkNavigation;
  stories: Story[];
  viewer: string;
};

export function BusinessLinks({ nav, stories, viewer }: BusinessLinksProps) {
  const { status, electorate } = useMotionLabels();
  return stories.map((story) => {
    const open = story.status === "Open";
    const ballot = electorate(story);
    return (
      <EditionLink
        key={story.id}
        anchorId={`proceeding-${story.id}`}
        nav={nav}
        page={open ? "story" : "decision"}
        id={story.id}
        className="institution-motion"
      >
        <span>
          <AppText as="small" variant="editionNote">
            <Trans>Motion № {story.id}</Trans> · {status[story.status]}
            {open && (story.closesAt !== undefined || story.closes) && (
              <>
                {" "}
                · <BallotDeadline motion={story} />
              </>
            )}
            {open && isElector(story, viewer) && !story.vote && (
              <Trans> · You can vote</Trans>
            )}
          </AppText>
          {story.title}
          <span className="assembly-count">{ballot.turnout}</span>
        </span>
        <ArrowRight aria-hidden="true" />
      </EditionLink>
    );
  });
}
