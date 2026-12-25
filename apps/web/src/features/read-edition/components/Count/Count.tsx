import { AppText } from "@/components/app/AppText";
import { Trans, useLingui } from "@lingui/react/macro";
import { useId } from "react";
import { AppButton as Button } from "@/components/app/AppButton";
import { AppInput } from "@/components/app/AppInput";
import { Check } from "lucide-react";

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
        <AppText as="small" variant="editionNote" role="alert" id={hint}>
          {message}
        </AppText>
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
