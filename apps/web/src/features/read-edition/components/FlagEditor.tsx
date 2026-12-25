import { useState } from "react";
import { Trans, useLingui } from "@lingui/react/macro";
import { Check, RotateCcw } from "lucide-react";
import { AppButton } from "@/components/app/AppButton";
import { AppInput } from "@/components/app/AppInput";
import { AppText } from "@/components/app/AppText";
import { defaultFlag, flagColours, type FlagDesign } from "../model/flag";
import { GroupFlag } from "./GroupFlag";
import "./flag-editor.css";

type Props = {
  name: string;
  design?: FlagDesign;
  onApply: (flag: FlagDesign) => void;
  onCancel: () => void;
};
export function FlagEditor({ name, design, onApply, onCancel }: Props) {
  const { t } = useLingui();
  const [draft, setDraft] = useState(design ?? defaultFlag(name));
  const choices = {
    shape: {
      standard: t`Classic`,
      round: t`Rounded`,
      notch: t`Curved`,
      fork: t`Forked`,
    },
    pattern: {
      plain: t`Plain`,
      stripe: t`Stripe`,
      rails: t`Bands`,
      corners: t`Corners`,
    },
    colour: {
      gold: t`Gold`,
      ivory: t`Ivory`,
      poppy: t`Poppy`,
      pine: t`Pine`,
      blue: t`Blue`,
      sky: t`Sky`,
      lilac: t`Lilac`,
      orange: t`Orange`,
    },
  } satisfies { [K in keyof FlagDesign]: Record<FlagDesign[K], string> };
  const labels = { shape: t`Shape`, pattern: t`Pattern`, colour: t`Colour` };
  const original = design ?? defaultFlag(name);
  const fields = Object.keys(labels) as (keyof FlagDesign)[];
  return (
    <form
      className="flag-editor"
      onSubmit={(event) => {
        event.preventDefault();
        onApply(draft);
      }}
    >
      <div className="flag-proof">
        <GroupFlag name={name} design={draft} />
        <AppText as="p" variant="edition">
          {name}
        </AppText>
      </div>
      {fields.map((key) => {
        const colours = key === "colour";
        return (
          <fieldset key={key}>
            <legend>
              {labels[key]}
              {colours && <span> · {choices.colour[draft.colour]}</span>}
            </legend>
            <div className={colours ? "flag-colours" : "flag-options"}>
              {Object.entries(choices[key]).map(([value, label]) => {
                const selected = draft[key] === value;
                const candidate = { ...draft, [key]: value };
                const [background, color] = flagColours[candidate.colour];
                return (
                  <label key={value} title={label}>
                    <AppInput
                      type="radio"
                      name={key}
                      className="sr-only"
                      checked={selected}
                      onChange={() => setDraft(candidate)}
                    />
                    {colours ? (
                      <>
                        <span className="sr-only">{label}</span>
                        <span className="swatch" style={{ background, color }}>
                          {selected && <Check aria-hidden="true" />}
                        </span>
                      </>
                    ) : (
                      <>
                        <GroupFlag name={name} design={candidate} sample />
                        {label}
                      </>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      <div className="flag-controls">
        <AppButton type="button" onClick={() => setDraft(defaultFlag(name))}>
          <RotateCcw aria-hidden="true" />
          <Trans>Reset</Trans>
        </AppButton>
        <AppButton type="button" onClick={onCancel}>
          <Trans>Cancel</Trans>
        </AppButton>
        <AppButton
          type="submit"
          className="solid"
          disabled={fields.every((key) => draft[key] === original[key])}
        >
          <Trans>Use flag</Trans>
        </AppButton>
      </div>
    </form>
  );
}
