import { Trans } from "@lingui/react/macro";
import { UserPlus, Clock3 } from "lucide-react";
import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import type { Edition } from "../hooks/useEdition";

type MembershipModel = Pick<Edition, "current" | "showProfile"> & {
  community: Pick<
    Edition["community"],
    "me" | "requestMembership" | "name" | "usesDemoProfiles"
  >;
};

export function MembershipRequest({ edition }: { edition: MembershipModel }) {
  const {
    current: { groupId },
    community: { me, name, requestMembership, usesDemoProfiles },
  } = edition;
  const requested = me.requests.includes(groupId);
  return (
    <div className="join-request">
      <AppButton
        id="membership-action"
        aria-haspopup={name ? undefined : "dialog"}
        className="outline"
        aria-describedby="join-hint"
        onClick={() =>
          name
            ? requestMembership(groupId)
            : edition.showProfile(usesDemoProfiles ? "join" : "signup")
        }
      >
        {requested ? (
          <>
            <Clock3 />
            <Trans>Withdraw request</Trans>
          </>
        ) : (
          <>
            <UserPlus />
            {name ? <Trans>Ask to join</Trans> : <Trans>Sign up to join</Trans>}
          </>
        )}
      </AppButton>
      <AppText
        id="join-hint"
        variant="editionCaption"
        className="group-note"
        role="status"
      >
        {requested ? (
          <Trans>Request pending. Each new motion sets who can vote.</Trans>
        ) : (
          <Trans>Only eligible members can vote.</Trans>
        )}{" "}
        {usesDemoProfiles && <Trans>Demo only.</Trans>}
      </AppText>
    </div>
  );
}
