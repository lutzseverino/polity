import { Trans, useLingui } from "@lingui/react/macro";
import { AppText } from "@/components/app/AppText";
import type { Election } from "../../model/institutions";

function ElectionDate({ day }: { day: string }) {
  const { i18n } = useLingui();
  return (
    <time dateTime={day}>
      {i18n.date(new Date(day), { dateStyle: "long", timeZone: "UTC" })}
    </time>
  );
}

export function ElectionNotice({
  election,
  guest,
}: {
  election: Election;
  guest?: boolean;
}) {
  const {
    candidaciesOpen,
    candidaciesCloseOn,
    eligibility,
    nextStep: { officer, duty },
    voteOn,
  } = election;
  return (
    <AppText as="span" variant="edition" className="election-notice">
      <b>
        {candidaciesOpen ? (
          <Trans>
            Nominations open until <ElectionDate day={candidaciesCloseOn} />
          </Trans>
        ) : (
          <Trans>
            Nominations closed on <ElectionDate day={candidaciesCloseOn} />
          </Trans>
        )}
      </b>{" "}
      {eligibility}{" "}
      {guest && <Trans>As a guest, you can’t stand or vote.</Trans>}{" "}
      <Trans>
        {officer.role} {officer.holder} {duty} before the vote on{" "}
        <ElectionDate day={voteOn} />.
      </Trans>
    </AppText>
  );
}
