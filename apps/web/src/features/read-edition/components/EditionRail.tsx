import { useMotionLabels } from "./useMotionLabels";

import { EditionLink } from "./EditionLink";
import { AppButton as Button } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import { Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight } from "lucide-react";
import { Seal } from "./Seal";

import { type Edition } from "../hooks/useEdition";

type EditionRailModel = {
  nav: Pick<Edition["nav"], "canLink" | "href" | "openPage">;
  community: Pick<Edition["community"], "stories">;
};
export function EditionRail({ edition }: { edition: EditionRailModel }) {
  const { t, i18n } = useLingui();
  const { status, electorate } = useMotionLabels();
  const { stories } = edition.community;
  const results = stories.filter((m) => m.status !== "Open");
  return (
    <aside aria-label={t`From across Polity`}>
      <div className="rail">
        <section>
          <AppText as="h2" variant="editionSection">
            <Trans>In reply</Trans>
          </AppText>
          {stories
            .filter((m) => m.replies.length)
            .slice(0, 3)
            .map((m) => (
              <EditionLink
                key={m.id}
                className="letter"
                anchorId={`discussion-${m.id}`}
                nav={edition.nav}
                page="reply"
                id={m.id}
                replyId={m.replies[0].id}
              >
                <span>“{m.replies[0].text}”</span>
                <AppText as="small" variant="editionNote">
                  <b>{m.replies[0].author}</b> · {m.group}{" "}
                </AppText>
              </EditionLink>
            ))}
        </section>
        <section>
          <AppText as="h2" variant="editionSection">
            <Trans>On the record</Trans>
          </AppText>
          {results.slice(0, 3).map((m) => (
            <EditionLink
              anchorId={`decision-${m.id}`}
              className="record"
              key={m.id}
              nav={edition.nav}
              page="decision"
              id={m.id}
            >
              <Seal name={m.group} mono />
              <span>
                <AppText as="small" variant="editionNote">
                  {m.electorate && <>{electorate(m).title} · </>}
                  {status[m.status]} {i18n.number(m.yes)}–{i18n.number(m.no)} ·{" "}
                  {m.group}
                </AppText>
                {m.title}{" "}
              </span>
            </EditionLink>
          ))}
        </section>
        <section>
          <AppText as="h2" variant="editionSection">
            <Trans>Your desk</Trans>
          </AppText>
          <Button
            className="desk-shortcut"
            onClick={() => edition.nav.openPage("desk")}
          >
            <Trans>See my activity</Trans> <ArrowRight aria-hidden="true" />
          </Button>
        </section>
      </div>
    </aside>
  );
}
