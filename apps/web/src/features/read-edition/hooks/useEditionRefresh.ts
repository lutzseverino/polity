import { useLingui } from "@lingui/react/macro";
import { useState } from "react";
import type { CommunityService } from "../model/community";
import type { useCommunity } from "./useCommunity";
import type { useEditionNavigation } from "./useEditionNavigation";

export function useEditionRefresh(
  reader: Pick<ReturnType<typeof useEditionNavigation>, "front" | "say">,
  community: Pick<ReturnType<typeof useCommunity>, "reload">,
  service?: CommunityService,
) {
  const { t } = useLingui();
  const [refreshing, setRefreshing] = useState(false);
  async function refresh() {
    if (!service) {
      // The demo already holds the latest edition. Re-render the feed and
      // its relative dates without resetting the session on a page reload.
      reader.say(t`Edition refreshed.`, "announce");
      return;
    }
    if (refreshing) return;
    setRefreshing(true);
    reader.say(t`Checking for new stories…`, "announce");
    const result = await community.reload(service);
    setRefreshing(false);
    if (!result) return;
    const messages = {
      busy: t`Finish saving your changes before refreshing.`,
      changed: t`Your account changed. Reload the page to switch accounts.`,
      failed: t`Couldn’t refresh. You’re still reading the last edition.`,
      loaded: t`Edition refreshed.`,
    };
    reader.say(messages[result], result === "loaded" ? "announce" : "toast");
  }
  return {
    refreshing,
    refresh: () => void refresh(),
    refreshEdition: () => {
      reader.front();
      void refresh();
    },
  };
}
