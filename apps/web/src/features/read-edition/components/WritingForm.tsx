import { Trans } from "@lingui/react/macro";
import { type ComponentProps, useRef, useState } from "react";

import { AppButton } from "@/components/app/AppButton";
import {
  AppDialog,
  AppDialogContent,
  AppDialogDescription,
  AppDialogTitle,
} from "@/components/app/AppDialog";

export function WritingForm({
  dirty,
  onDiscard,
  ...form
}: ComponentProps<"form"> & {
  dirty: boolean;
  onDiscard?: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const keepEditing = useRef<HTMLButtonElement>(null);
  const lastField = useRef<HTMLElement>(null);
  return (
    <>
      <form
        {...form}
        onFocus={(event) => {
          if (event.target.matches("input, textarea, select"))
            lastField.current = event.target;
        }}
        onReset={(event) => {
          event.preventDefault();
          if (!onDiscard) return;
          if (!dirty) {
            onDiscard();
            return;
          }
          // A writer can hide the title field before choosing Cancel.
          if (!lastField.current?.isConnected)
            lastField.current = event.currentTarget.querySelector("textarea");
          setConfirming(true);
        }}
        onKeyDown={(event) => {
          if (
            !onDiscard ||
            event.key !== "Escape" ||
            event.defaultPrevented ||
            event.nativeEvent.isComposing
          )
            return;
          // The desktop dialog listens on document. The key that opens it
          // must not reach its newly mounted Escape listener.
          event.stopPropagation();
          event.preventDefault();
          event.currentTarget.reset();
        }}
      />
      {confirming && (
        <AppDialog open onOpenChange={setConfirming}>
          <AppDialogContent
            data-edition="extra"
            className="s-dialog"
            initialFocus={keepEditing}
            finalFocus={lastField}
          >
            <header>
              <AppDialogTitle>
                <Trans>Discard changes?</Trans>
              </AppDialogTitle>
              <AppDialogDescription>
                <Trans>Your published text will stay as it is.</Trans>
              </AppDialogDescription>
            </header>
            <div className="inside">
              <AppButton
                className="outline"
                ref={keepEditing}
                onClick={() => setConfirming(false)}
              >
                <Trans>Keep editing</Trans>
              </AppButton>
              <AppButton className="discard-proposal" onClick={onDiscard}>
                <Trans>Discard changes</Trans>
              </AppButton>
            </div>
          </AppDialogContent>
        </AppDialog>
      )}
    </>
  );
}
