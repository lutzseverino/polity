import type { Motion } from "../model/motions";
import { useLingui } from "@lingui/react/macro";

export function useMotionLabels() {
  const { t, i18n } = useLingui();
  return {
    electorate: (m: Motion) => {
      const cast = i18n.number(m.yes + m.no);
      const total = i18n.number(m.seats);
      if (m.electorate === "office_holders") {
        const office = m.office || t`Officeholder`;
        return {
          title: t`${office} vote`,
          note:
            m.office === "Council"
              ? t`Only councillors vote.`
              : t`Only officeholders vote.`,
          turnout:
            m.office === "Council"
              ? t`${cast} of ${total} councillors voted`
              : t`${cast} of ${total} officeholders voted`,
        };
      }
      return {
        title:
          m.electorate === "active_members" ? t`Citizen vote` : t`Member vote`,
        note:
          m.electorate === "active_members"
            ? t`Only eligible citizens vote.`
            : t`Only members vote.`,
        turnout:
          m.electorate === "active_members"
            ? t`${cast} of ${total} citizens voted`
            : t`${cast} of ${total} members voted`,
      };
    },
    status: { Open: t`Open`, Passed: t`Passed`, Rejected: t`Rejected` },
    side: { Aye: t`Aye`, Nay: t`Nay` },
    verdict: { Aye: t`Right call`, Nay: t`Wrong call` },
  };
}
