import { AppText } from "@/components/app/AppText";
import { useStickyIndex } from "../hooks/useNavigationHeight";
import { useSectionLabels } from "../hooks/useSectionLabels";
import { Trans, useLingui } from "@lingui/react/macro";
import {
  Bookmark,
  CircleHelp,
  House,
  BookOpen,
  UsersRound,
  ChevronRight,
} from "lucide-react";
import { AppButton } from "@/components/app/AppButton";
import { Seal } from "./Seal";
import { EditionLink } from "./EditionLink";
import type { Edition } from "../hooks/useEdition";
import { pendingBallots } from "../model/ballot";

type IndexProps = Pick<Edition, "ownGroups"> & {
  nav: Pick<
    Edition["nav"],
    "page" | "context" | "front" | "show" | "openPage" | "href" | "canLink"
  >;
  community: Pick<Edition["community"], "stories" | "name">;
};

export function EditionIndex({ edition }: { edition: IndexProps }) {
  const { t } = useLingui();
  const { page, show, front, openPage } = edition.nav;
  const { stories, name: reader } = edition.community;
  const index = useStickyIndex();
  const groups = edition.ownGroups;
  const due = pendingBallots(stories, reader);
  const directory = [
    ...new Map(
      stories.map((s) => [s.groupId, { id: s.groupId, name: s.group }]),
    ).values(),
  ];
  const featured = groups.length ? groups : directory.slice(0, 3);
  const { active: current, group: inGroup } = edition.nav.context;
  function groupLink({ id, name }: { id: string; name: string }) {
    return (
      <AppButton
        id={`index-group-${id}`}
        aria-current={
          inGroup === id ? (page === "group" ? "page" : "location") : undefined
        }
        onClick={() => openPage("group", id)}
      >
        <Seal mono name={name} />
        {name}
        <span className="sr-only">
          {" "}
          <Trans>group</Trans>
        </span>
      </AppButton>
    );
  }
  const labels = useSectionLabels();
  const links = [
    { label: labels["Home"], icon: House, id: "Home" },

    { label: labels["Following"], icon: UsersRound, id: "Following" },
    { label: labels["Saved"], icon: Bookmark, id: "Saved" },
  ] as const;
  return (
    <nav ref={index} className="edition-index" aria-label={t`Sections`}>
      <div>
        {links.map(({ id, icon: Icon, label }) => (
          <AppButton
            key={id}
            id={`index-${id.replaceAll(" ", "-")}`}
            aria-current={
              current === id ? (page ? "location" : "page") : undefined
            }
            onClick={(event) => front(id, "", event.currentTarget)}
          >
            <Icon />
            {label}
          </AppButton>
        ))}
      </div>
      <div>
        <AppText as="h2" variant="editionSection">
          {groups.length ? t`My groups` : t`Discover groups`}
        </AppText>
        {featured.map(({ id, name }) => {
          const pending = due.find((s) => s.groupId === id);
          return (
            <div key={id}>
              {groupLink({ id, name })}
              {pending && (
                <AppButton
                  className="index-ballot"
                  onClick={() => openPage("story", pending.id)}
                >
                  <Trans>Your vote is due</Trans>
                  <ChevronRight />
                </AppButton>
              )}
            </div>
          );
        })}
        <EditionLink
          nav={edition.nav}
          page="groups"
          anchorId="index-groups"
          aria-current={
            page === "groups"
              ? "page"
              : current === "Groups" &&
                  !featured.some((entry) => entry.id === inGroup)
                ? "location"
                : undefined
          }
        >
          <BookOpen aria-hidden="true" />
          <Trans>All groups</Trans>
        </EditionLink>
      </div>
      <AppButton onClick={() => show("help")}>
        <CircleHelp />
        <Trans>How it works</Trans>
      </AppButton>
    </nav>
  );
}
