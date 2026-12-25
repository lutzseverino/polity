import { useLingui } from "@lingui/react/macro";
import type { Section } from "../model/navigation";

export function useSectionLabels() {
  const { t } = useLingui();
  const labels: Record<Section, string> = {
    Posts: t`Posts`,
    Articles: t`Articles`,
    Motions: t`Motions`,
    Home: t`Home`,
    "Open votes": t`Open votes`,
    Results: t`Results`,
    Following: t`Following`,
    Saved: t`Saved`,
  };
  return labels;
}
