import { Trans } from "@lingui/react/macro";
import { Check, Plus } from "lucide-react";

import { AppButton } from "@/components/app/AppButton";

export function FollowButton({
  variant = "follow",
  label,
  followed,
  onFollow,
}: Readonly<{
  variant?: "follow" | "outline" | "solid";
  label?: string;
  followed: boolean;
  onFollow: () => void;
}>) {
  return (
    <AppButton
      type="button"
      className={variant}
      aria-label={label}
      aria-pressed={followed}
      onClick={onFollow}
    >
      {followed ? (
        <>
          <Check aria-hidden="true" />
          <Trans>Following</Trans>
        </>
      ) : (
        <>
          <Plus aria-hidden="true" />
          <Trans>Follow</Trans>
        </>
      )}
    </AppButton>
  );
}
