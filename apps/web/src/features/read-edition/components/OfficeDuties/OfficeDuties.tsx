import { Trans } from "@lingui/react/macro";
import { ArrowRight } from "lucide-react";
import { AppText } from "@/components/app/AppText";
import type { Story } from "../../model/ballot";
import type { GroupCharter } from "../../model/government";
import { officeId } from "../../model/institutions";
import { EditionLink, type LinkNavigation } from "../EditionLink";
import { Insignia } from "../Insignia";

type Props = { story: Story; charter?: GroupCharter; nav: LinkNavigation };

// Only link the duties explicitly published for this proceeding. A holder's
// responsibility says nothing about their own vote.
export function OfficeDuties({ story, charter, nav }: Props) {
  const officers = charter?.institutions
    ?.flatMap((body) => body.offices)
    .filter((office) => office.business?.motion === story.id);
  if (!officers?.length) return null;
  return (
    <section className="office-duties" aria-labelledby="office-duties">
      <AppText
        as="h2"
        variant="editionHeading"
        id="office-duties"
        className="group-heading"
      >
        <Trans>Official duties</Trans>
      </AppText>
      {officers.map((office) => (
        <EditionLink
          key={officeId(office)}
          page="group"
          id={story.groupId}
          groupView="government"
          office={officeId(office)}
          nav={nav}
          anchorId={`duty-${officeId(office)}`}
        >
          <Insignia mark={office.insignia} />
          <span>
            <strong>
              {office.holder} · {office.role}
            </strong>
            {office.business?.duty}
          </span>
          <ArrowRight aria-hidden="true" />
        </EditionLink>
      ))}
    </section>
  );
}
