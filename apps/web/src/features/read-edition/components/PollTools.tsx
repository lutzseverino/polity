import { Trans, useLingui } from "@lingui/react/macro";
import { useId, useState } from "react";
import { AppButton as Button } from "@/components/app/AppButton";
import { AppTextarea } from "@/components/app/AppTextarea";
import { AppInput } from "@/components/app/AppInput";
import { Copy, Check, Share2 } from "lucide-react";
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
      <small role="status">{status}</small>
    </div>
  );
}
export function Count({
  title,
  values,
  onValues,
  onDone,
}: {
  title: string;
  values: [string, string];
  onValues: (counts: [string, string]) => void;
  onDone: (yes: number, no: number) => void;
}) {
  const { t } = useLingui();
  const [yes, no] = values;
  const hint = useId();
  const invalid = values.map(
    (value) =>
      value !== "" &&
      (!Number.isInteger(Number(value)) ||
        Number(value) < 0 ||
        Number(value) > 999),
  );
  const missing = values.includes("");
  const message = invalid.some(Boolean)
    ? t`Enter whole numbers from 0 to 999.`
    : !missing && Number(yes) + Number(no) === 0
      ? t`Count at least one vote.`
      : "";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!missing && !message) onDone(Number(yes), Number(no));
      }}
    >
      <blockquote>{title}</blockquote>
      <div className="fields">
        {[t`Aye`, t`Nay`].map((s, i) => (
          <label key={s}>
            {s}
            <AppInput
              data-edition-field=""
              type="number"
              inputMode="numeric"
              aria-invalid={invalid[i]}
              aria-describedby={message ? hint : undefined}
              min={0}
              max={999}
              required
              value={i ? no : yes}
              onChange={(e) =>
                onValues(i ? [yes, e.target.value] : [e.target.value, no])
              }
            />
          </label>
        ))}
      </div>
      {message && (
        <small role="alert" id={hint}>
          {message}
        </small>
      )}
      <Button
        className="solid"
        type="submit"
        disabled={missing || Boolean(message)}
      >
        <Check />
        <Trans>Make a result clipping</Trans>
      </Button>
    </form>
  );
}
