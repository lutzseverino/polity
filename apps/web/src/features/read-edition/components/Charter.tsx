import { Trans } from "@lingui/react/macro";

import { AppText } from "@/components/app/AppText";
import { Seal } from "./Seal";
import type { GroupCharter } from "../model/government";
export function Charter({
  charter,
  group,
}: {
  charter: GroupCharter;
  group: string;
}) {
  return (
    <section className="group-charter" aria-labelledby="charter-title">
      <div className="charter-heading">
        <AppText variant="edition" as="h3" id="charter-title" tabIndex={-1}>
          <Trans>Group charter</Trans>
        </AppText>
        <Seal name={group} mono />
      </div>
      {!!charter.institutions?.length && (
        <AppText variant="editionLead" className="group-purpose" as="p">
          {charter.purpose}
        </AppText>
      )}
      {charter.articles.map(({ subject, provision }, index) => (
        <div className="provision" key={subject}>
          <AppText variant="edition" as="h4">
            <span aria-hidden="true">§ {index + 1}</span> {subject}
          </AppText>
          <AppText variant="edition" as="p">
            {provision}
          </AppText>
        </div>
      ))}
    </section>
  );
}
