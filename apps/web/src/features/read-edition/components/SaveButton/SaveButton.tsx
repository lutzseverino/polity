import { useLingui } from "@lingui/react/macro";
import { Bookmark } from "lucide-react";

import { AppButton } from "@/components/app/AppButton";

export function SaveButton({
  motionId,
  context,
  saved,
  onSave,
}: Readonly<{
  motionId?: number;
  context?: string;
  saved: boolean;
  onSave: () => void;
}>) {
  const { t } = useLingui();
  const postLabel = saved ? t`Saved post` : t`Save post`;
  return (
    <AppButton
      type="button"
      className="save-entry"
      aria-label={
        motionId === undefined
          ? context
            ? postLabel + " · " + context
            : postLabel
          : saved
            ? t`Saved motion ${motionId}`
            : t`Save motion ${motionId}`
      }
      aria-pressed={saved}
      onClick={onSave}
    >
      <Bookmark fill={saved ? "currentColor" : "none"} aria-hidden="true" />
      <span className="min-w-[5.5ch] text-start">
        {saved ? t`Saved` : t`Save`}
      </span>
    </AppButton>
  );
}
