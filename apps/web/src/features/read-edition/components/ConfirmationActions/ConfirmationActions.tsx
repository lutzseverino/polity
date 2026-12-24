import type { ReactNode } from "react";
import { AppButton } from "@/components/app/AppButton";

type Choice = { label: ReactNode; onClick: () => void };

// Keep the non-destructive choice first in keyboard and visual order.
export function ConfirmationActions({
  keep,
  confirm,
}: Readonly<{ keep: Choice; confirm: Choice }>) {
  return (
    <>
      <AppButton
        type="button"
        className="solid"
        data-first=""
        onClick={keep.onClick}
      >
        {keep.label}
      </AppButton>
      <AppButton type="button" onClick={confirm.onClick}>
        {confirm.label}
      </AppButton>
    </>
  );
}
