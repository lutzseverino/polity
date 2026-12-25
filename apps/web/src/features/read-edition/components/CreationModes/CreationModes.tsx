import { AppText } from "@/components/app/AppText";
import { Trans, useLingui } from "@lingui/react/macro";
import { Feather, FilePenLine } from "lucide-react";
import type { ReactNode } from "react";
import { AppButton } from "@/components/app/AppButton";

type WritingMode = "motion" | "post";

export function CreationModes({
  mode,
  onChange,
  hasMotion,
  hasPost,
  children,
}: {
  mode: WritingMode;
  onChange: (mode: WritingMode) => void;
  hasMotion: boolean;
  hasPost: boolean;
  children?: ReactNode;
}) {
  const { t } = useLingui();
  return (
    <div
      className="creation-modes"
      role="group"
      aria-label={t`What are you writing?`}
    >
      {(["post", "motion"] as const).map((item) => {
        const active = item === mode;
        const draft = item === "motion" ? hasMotion : hasPost;
        return (
          <AppButton
            key={item}
            aria-pressed={active}
            onClick={() => !active && onChange(item)}
          >
            {item === "motion" ? (
              <>
                <FilePenLine />
                <Trans>Motion</Trans>
              </>
            ) : (
              <>
                <Feather />
                <Trans>Post</Trans>
              </>
            )}
            {draft && (
              <AppText as="small" variant="editionNote">
                <span className="sr-only">
                  <Trans>Draft</Trans>
                </span>
              </AppText>
            )}
          </AppButton>
        );
      })}
      {children}
    </div>
  );
}
