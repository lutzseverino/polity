import { AppText } from "@/components/app/AppText";
import { Trans, useLingui } from "@lingui/react/macro";
import { useState } from "react";
import { AppButton as Button } from "@/components/app/AppButton";
import { AppTextarea } from "@/components/app/AppTextarea";
import { Copy, Share2 } from "lucide-react";

export function CopyBlock({
  text,
  label,
  share = false,
}: {
  text: string;
  label: string;
  share?: boolean;
}) {
  const { t } = useLingui();
  const [status, set] = useState("");
  return (
    <div className={!share ? "copy-block compact" : "copy-block"}>
      <AppTextarea
        data-edition-field={share ? undefined : ""}
        id="chat"
        rows={3}
        readOnly
        aria-label={t`${label} text`}
        value={text}
      />
      <Button
        className="solid"
        onClick={() => {
          const manual = () => {
            const el = document.getElementById("chat");
            if (el instanceof HTMLTextAreaElement) {
              el.focus();
              el.select();
            }
            set(t`Text selected. Copy it using your device’s copy command.`);
          };
          if (!navigator.clipboard) {
            manual();
            return;
          }
          void navigator.clipboard
            .writeText(text)
            .then(() => set(t`Copied. Paste it into your group chat.`), manual);
        }}
      >
        <Copy />
        {label}
      </Button>
      {share && typeof navigator.share === "function" && (
        <Button
          className="outline"
          onClick={async () => {
            try {
              await navigator.share({ text });
              set(t`Share sheet closed. Count your friends’ replies here.`);
            } catch (error) {
              if (!(
                error instanceof DOMException && error.name === "AbortError"
              ))
                set(t`Sharing is unavailable here. Use Copy poll.`);
            }
          }}
        >
          <Share2 />
          <Trans>Share poll</Trans>
        </Button>
      )}
      <AppText as="small" variant="editionNote" role="status">
        {status}
      </AppText>
    </div>
  );
}
