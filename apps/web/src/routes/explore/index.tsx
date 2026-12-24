import { msg } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { createFileRoute } from "@tanstack/react-router";
import { AppPageHeader } from "@/components/app/AppPageHeader";
import { AppPageLayout } from "@/components/app/AppPageLayout";
import {
  AppCard,
  AppCardContent,
  AppCardHeader,
  AppCardTitle,
  AppCardDescription,
} from "@/components/app/AppCard";
import { AppLinkButton } from "@/components/app/AppLinkButton";

export const Route = createFileRoute("/explore/")({
  component: ExploreRoute,
  staticData: {
    shell: {
      label: msg`Explore`,
      level: "root",
      section: "explore",
      target: { to: "/explore" },
    },
  },
});

function ExploreRoute() {
  return (
    <AppPageLayout measure="focused">
      <AppPageHeader title={<Trans>Explore</Trans>} />
      <AppCard>
        <AppCardHeader>
          <AppCardTitle>
            <Trans>Polity Extra</Trans>
          </AppCardTitle>
          <AppCardDescription>
            <Trans>
              Try a vote, read a group’s decisions or draft a motion in a sample
              newspaper. Demo activity is separate from your account and resets
              on reload.
            </Trans>
          </AppCardDescription>
        </AppCardHeader>
        <AppCardContent>
          <AppLinkButton to="/extra">
            <Trans>Open the demo edition</Trans>
          </AppLinkButton>
        </AppCardContent>
      </AppCard>
    </AppPageLayout>
  );
}
