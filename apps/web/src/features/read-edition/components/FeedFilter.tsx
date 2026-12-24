import { CircleHelp } from "lucide-react";
import { AppButton } from "@/components/app/AppButton";
import { usePhoneLayout } from "../hooks/useEditionLayout";
import { useLingui } from "@lingui/react/macro";
import {
  AppNativeSelect,
  AppNativeSelectOption,
} from "@/components/app/AppNativeSelect";
import { useSectionLabels } from "../hooks/useSectionLabels";
import {
  homeSections,
  type HomeFilter,
  type Section,
} from "../model/navigation";

export function FeedFilter({
  section,
  onChange,
  onHelp,
}: {
  section: Section;
  onHelp: () => void;
  onChange: (section: HomeFilter) => void;
}) {
  const { t } = useLingui();
  const labels = useSectionLabels();
  const mobile = usePhoneLayout();
  return (
    <div
      className="feed-filter"
      data-filtered={section !== "Home" || undefined}
    >
      <AppNativeSelect
        className="edition-choice"
        id="home-filter"
        aria-label={t`Filter Home`}
        value={section}
        onChange={(event) => {
          const selected = homeSections.find(
            (choice) => choice === event.target.value,
          );
          if (selected) onChange(selected);
        }}
      >
        {homeSections.map((value) => (
          <AppNativeSelectOption key={value} value={value}>
            {value === "Home" ? t`All stories` : labels[value]}
          </AppNativeSelectOption>
        ))}
      </AppNativeSelect>
      {mobile && (
        <AppButton
          className="phone-guide"
          aria-label={t`How it works`}
          aria-haspopup="dialog"
          onClick={onHelp}
        >
          <CircleHelp aria-hidden="true" />
        </AppButton>
      )}
    </div>
  );
}
