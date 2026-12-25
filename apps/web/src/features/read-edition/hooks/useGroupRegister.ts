import { useState } from "react";
import { useLingui } from "@lingui/react/macro";
import type { EditionNavigation } from "../model/navigation";
import type { Story } from "../model/ballot";
import type { useEditionNavigation } from "./useEditionNavigation";
import { useOfficeElectionCandidacies } from "./useOfficeElectionCandidacies";
import type { FlagDesign } from "../model/flag";
import type { CouncilPlace } from "../model/institutions";

type FlagPreviews = Record<string, FlagDesign>;
const noPreviews: FlagPreviews = {};

export function useGroupRegister(
  navigation: EditionNavigation,
  nav: Pick<ReturnType<typeof useEditionNavigation>, "closeThen" | "say">,
  current: Story | undefined,
  readerId: string,
) {
  const { t } = useLingui();
  const officeElectionCandidacies = useOfficeElectionCandidacies();
  const [previews, setPreviews] = useState<Record<string, FlagPreviews>>({});
  const [councils, setCouncils] = useState<Record<string, CouncilPlace>>({});
  return {
    flags: previews[readerId] ?? noPreviews,
    officeElectionCandidacies,
    applyFlag: (design: FlagDesign) => {
      if (!current) return;
      setPreviews((previous) => ({
        ...previous,
        [readerId]: { ...previous[readerId], [current.groupId]: design },
      }));
      nav.closeThen(() =>
        nav.say(t`Flag updated for ${current.group} in this preview.`),
      );
    },
    councils,
    rememberCouncil: (id: string, place: CouncilPlace, office: string) => {
      setCouncils((previous) => ({ ...previous, [id]: place }));
      // A seat is a shareable selection, not another step in browser history.
      // Keep the visit key so Back restores the same keyboard and scroll position.
      const here = navigation.read();
      if (here?.page === "group" && here.groupView === "government")
        navigation.write({ ...here, office }, true);
    },
  };
}
