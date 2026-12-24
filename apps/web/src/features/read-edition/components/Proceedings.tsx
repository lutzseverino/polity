import { createContext, useContext, useState, type ReactNode } from "react";
import type { Edition } from "../hooks/useEdition";
import { Trans, useLingui } from "@lingui/react/macro";
import { ChevronDown } from "lucide-react";
import { AppText } from "@/components/app/AppText";
import { isCastingVote, isElector, type Story } from "../model/ballot";
import type { LinkNavigation } from "./EditionLink";
import { Motion } from "./Motion";
import { headlineSize } from "../model/excerpt";
import { MotionByline } from "./MotionByline";

type Props = {
  community: Pick<Edition["community"], "me" | "take" | "saveMotion">;
  lead?: boolean;
  filed?: boolean;
  story: Story;
  nav: LinkNavigation & Pick<Edition["nav"], "show">;
  viewer: string;
  onVote: (id: number) => void;
};

const Comparisons = createContext<{
  expanded: Record<number, boolean>;
  remember: (id: number, open: boolean) => void;
} | null>(null);

// Restore the group's height on the first render, before Back restores scroll.
export function ReaderComparisons({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  function remember(id: number, open: boolean) {
    setExpanded((previous) => ({ ...previous, [id]: open }));
  }
  return <Comparisons value={{ expanded, remember }}>{children}</Comparisons>;
}

const percentWidth = (n: number, total: number) => `${(100 * n) / total}%`;
function PublicGallery({ story }: { story: Story }) {
  const { i18n } = useLingui();
  const comparisons = useContext(Comparisons);
  const expanded = comparisons?.expanded[story.id] ?? false;
  const cast = story.yes + story.no;
  const opinions = story.publicYes + story.publicNo;
  const percent = (n: number, total: number) =>
    i18n.number(n / total, { style: "percent", maximumFractionDigits: 1 });
  if (!opinions) return null;
  return (
    <details
      className="public-gallery"
      open={expanded}
      onToggle={({ currentTarget }) => {
        if (currentTarget.open !== expanded)
          comparisons?.remember(story.id, currentTarget.open);
      }}
    >
      <summary>
        <Trans>Compare reader opinion</Trans>
        <span className="sr-only">
          {" "}
          · <Trans>Motion № {story.id}</Trans>
        </span>
        <ChevronDown aria-hidden="true" />
      </summary>
      <div>
        {cast > 0 && (
          <span>
            <Trans>{percent(story.yes, cast)} of votes cast are aye.</Trans>
          </span>
        )}
        {cast > 0 && (
          <span className="opinion-bar" aria-hidden="true">
            <span style={{ width: percentWidth(story.yes, cast) }} />
          </span>
        )}
        <span>
          <Trans>
            {percent(story.publicYes, opinions)} of {i18n.number(opinions)}{" "}
            readers are for it.
          </Trans>
        </span>
        <span className="opinion-bar" aria-hidden="true">
          <span style={{ width: percentWidth(story.publicYes, opinions) }} />
        </span>
        <span>
          <Trans>Reader opinions never count towards the result.</Trans>
        </span>
      </div>
    </details>
  );
}

export function Proceeding({
  community,
  lead,
  filed,
  story,
  nav,
  viewer,
  onVote,
}: Props) {
  const eligible = isElector(story, viewer);
  const open = story.status === "Open";
  return (
    <li
      className="proceeding"
      data-final={!open}
      data-headline={headlineSize(story.title)}
    >
      <MotionByline story={story} nav={nav} filed={filed} />
      <Motion
        view="group"
        story={story}
        nav={nav}
        community={community}
        eligible={eligible}
        lead={lead}
        onVote={onVote}
        tieNote={
          isCastingVote(story) && (
            <div className="casting-note">
              <AppText variant="edition" as="h4">
                <Trans>One vote left</Trans>
              </AppText>
              {eligible ? (
                <Trans>Your vote breaks the tie.</Trans>
              ) : story.electorate ? (
                <Trans>The remaining voter breaks the tie.</Trans>
              ) : (
                <Trans>Only {story.group} members can break this tie.</Trans>
              )}
            </div>
          )
        }
        tools={open && <PublicGallery story={story} />}
      />
    </li>
  );
}
