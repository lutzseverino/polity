import { AppText } from "@/components/app/AppText";
import { useEffect, useRef, useState } from "react";
import { Trans, useLingui } from "@lingui/react/macro";
import { Download } from "lucide-react";
import { AppButton } from "@/components/app/AppButton";
import { Seal } from "../Seal";
import { renderClipping } from "../print";

// A clipping accepts only public fields. The member roll belongs to the decision.
type ClippingProps = Readonly<{
  group: string;
  title: string;
  yes: number;
  no: number;
  ballotTitle?: string;
  motionId?: number;
  decision?: "Passed" | "Rejected";
  demo?: boolean;
}>;

export function Clipping({
  group,
  title,
  yes,
  no,
  decision,
  ballotTitle,
  motionId,
  demo,
}: ClippingProps) {
  const { t, i18n } = useLingui();
  const official = !!decision;
  const passed = decision ? decision === "Passed" : yes > no;
  const outcome = official
    ? passed
      ? t`Passed`
      : t`Rejected`
    : yes === no
      ? t`Tie`
      : passed
        ? t`Ayes win`
        : t`Nays win`;
  const tally = t`${i18n.number(yes)} aye, ${i18n.number(no)} nay`;
  const heading = official
    ? ballotTitle
      ? t`Polity / ${ballotTitle}`
      : t`Polity / Member vote`
    : t`Polity / Chat poll`;
  const footer = official
    ? demo
      ? t`Polity · Simulated group decision`
      : t`Polity · Group decision`
    : t`Polity · Informal chat result`;
  const summary = t`${group} · ${title} · ${outcome} · ${tally} · ${footer}`;
  return (
    <ClippingPreview
      key={summary}
      motionId={motionId}
      summary={summary}
      data={{ group, title, heading, footer, passed, outcome, tally, official }}
    />
  );
}

function ClippingPreview({
  data,
  summary,
  motionId,
}: {
  motionId?: number;
  data: Parameters<typeof renderClipping>[1];
  summary: string;
}) {
  const { t } = useLingui();
  const art = useRef<HTMLDivElement>(null);
  const [png, setPng] = useState<string | null>();
  const [notice, setNotice] = useState("");
  const { group, title, heading, footer, passed, outcome, tally, official } =
    data;
  useEffect(() => {
    if (!art.current) return;
    let current = true;
    void renderClipping(art.current, {
      group,
      title,
      heading,
      footer,
      passed,
      outcome,
      tally,
      official,
    }).then(
      (url) => {
        if (current) setPng(url);
      },
      () => {
        if (current) setPng(null);
      },
    );
    return () => {
      current = false;
    };
  }, [group, title, heading, footer, passed, outcome, tally, official]);
  return (
    <>
      <div ref={art} hidden aria-hidden="true">
        <Seal name={group} mono />
      </div>
      <figure className="clipping">
        {png ? (
          <img src={png} alt={summary} />
        ) : (
          <figcaption>{summary}</figcaption>
        )}
      </figure>
      <AppButton
        className="outline"
        disabled={!png}
        onClick={() => {
          if (!png) return;
          const link = document.createElement("a");
          link.download = data.official
            ? motionId
              ? `Polity-Motion-${motionId}.png`
              : "Polity-Vote.png"
            : "Polity-Chat-Poll.png";
          link.href = png;
          link.click();
          setNotice(t`Clipping prepared. Check your downloads.`);
        }}
      >
        <Download />
        <Trans>Save clipping as PNG</Trans>
      </AppButton>
      <AppText as="small" variant="editionNote" role="status">
        {png === null
          ? t`Image unavailable. You can still copy the result below.`
          : notice}
      </AppText>
    </>
  );
}
