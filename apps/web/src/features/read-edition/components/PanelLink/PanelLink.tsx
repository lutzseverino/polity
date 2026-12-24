import type { ReactNode } from "react";

import { AppButton } from "@/components/app/AppButton";

import type { Panel } from "../../model/navigation";

export function PanelLink({
  show,
  to,
  children,
}: {
  show: (panel: Panel) => void;
  to: Panel;
  children: ReactNode;
}) {
  return (
    <AppButton type="button" variant="ghost" onClick={() => show(to)}>
      {children}
    </AppButton>
  );
}
