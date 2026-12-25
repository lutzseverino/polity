import { MotionFolio } from "../MotionFolio";
import type { ReactNode } from "react";
import { Trans } from "@lingui/react/macro";
import { ArrowRight } from "lucide-react";
import { AppText } from "@/components/app/AppText";
import { Seal } from "../Seal";
import { EditionBrand } from "../EditionBrand";
import type { Story } from "../../model/ballot";
import { EditionLink, type LinkNavigation } from "../EditionLink";

type SheetProps = Readonly<{
  group: string;
  heading?: ReactNode;
  children: ReactNode;
  filing?: { story: Story; nav: LinkNavigation };
}>;

// The register keeps its shape from a private draft to a binding decision.
// Only a filed motion has an identifying number and a link to a group.
export function MotionSheet({ group, heading, children, filing }: SheetProps) {
  const identity = group ? (
    <>
      <Seal name={group} mono />
      <span>
        {group} {filing && <ArrowRight aria-hidden="true" />}
      </span>
    </>
  ) : (
    <EditionBrand />
  );
  return (
    <div className="decision-sheet" data-print="sheet">
      <MotionFolio story={filing?.story} />
      {filing ? (
        <EditionLink
          className="decision-byline"
          nav={filing.nav}
          page="group"
          id={filing.story.groupId}
        >
          {identity}
        </EditionLink>
      ) : (
        <div className="decision-byline">{identity}</div>
      )}
      <AppText
        variant="edition"
        className="register-title"
        data-custom-heading={heading ? "" : undefined}
      >
        {heading ?? <Trans>Motion to adopt a rule</Trans>}
      </AppText>
      {children}
      <div className="register-foot">
        <span>
          <Trans>Polity · Motions</Trans>
        </span>
        <span aria-hidden="true">❦</span>
        <span>
          <Trans>Page 1 of 1</Trans>
        </span>
      </div>
    </div>
  );
}
