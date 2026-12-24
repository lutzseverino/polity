import { Plural, Trans, useLingui } from "@lingui/react/macro";
import { ArrowRight, ScrollText } from "lucide-react";
import { branchId, type Institution } from "../model/institutions";
import { ElectionNotice } from "./ElectionNotice";
import { CivicMark } from "./CivicMark";
import { EditionLink, type LinkNavigation } from "./EditionLink";
import "./power-map.css";

type Props = {
  nav: LinkNavigation;
  groupId: string;
  bodies: readonly Institution[];
  voters?: number;
  citizens: boolean;
  viewer?: string;
  charter: boolean;
};

export function PowerMap({
  nav,
  groupId,
  bodies,
  voters,
  citizens,
  viewer,
  charter,
}: Props) {
  const { t } = useLingui();
  const target = {
    nav,
    page: "group",
    groupView: "government",
    id: groupId,
  } as const;
  const elected = bodies.length > 0 && bodies.every((body) => body.elected);
  return (
    <nav
      id="power-map"
      tabIndex={-1}
      className="power-map"
      aria-label={t`Government structure`}
    >
      {voters !== undefined && (
        <EditionLink
          {...target}
          anchorId="map-assembly"
          mapTarget="assembly"
          className="map-node map-electorate"
        >
          <CivicMark kind="assembly" />
          <span className="map-copy">
            <strong>
              {citizens ? t`Citizens` : t`Members`}{" "}
              <ArrowRight aria-hidden="true" />
            </strong>
            <span className="map-number">
              <Plural
                value={voters}
                one="# eligible voter"
                other="# eligible voters"
              />
            </span>
            <span className="map-remit">
              {elected ? (
                <Trans>Vote on rules and elect each branch directly</Trans>
              ) : (
                <Trans>Decide the rules together, one vote each</Trans>
              )}
            </span>
          </span>
        </EditionLink>
      )}
      {!!bodies.length && (
        <div
          className="branches"
          data-connected={voters !== undefined || undefined}
          data-count={bodies.length}
        >
          {bodies.map((body) => {
            const seat = body.offices.findIndex(
              (o) => !!viewer && o.holder === viewer,
            );
            const slug = branchId(body);
            const electedBody = body.elected;
            return (
              <EditionLink
                key={slug}
                {...target}
                anchorId={`map-${slug}`}
                mapTarget={slug}
                className="map-node"
              >
                <CivicMark kind={body.kind} />
                <span className="map-copy">
                  <strong>
                    {body.name}
                    {"\u00a0"}
                    <ArrowRight aria-hidden="true" />
                  </strong>
                  <span className="map-number">
                    {electedBody ? (
                      <>
                        {body.offices.length} {electedBody.label}
                        {electedBody.cycle && <> · {electedBody.cycle}</>}
                      </>
                    ) : (
                      body.offices.map((o) => o.holder).join(", ")
                    )}
                    {seat >= 0 && (
                      <b>
                        {" "}
                        ·{" "}
                        {body.kind === "council"
                          ? t`Your seat · ${seat + 1}`
                          : t`You`}
                      </b>
                    )}
                  </span>
                  <span className="map-remit">
                    {electedBody?.responsibility ?? body.term}
                  </span>
                </span>
                {body.kind === "council" && body.election && (
                  <ElectionNotice election={body.election} />
                )}
              </EditionLink>
            );
          })}
        </div>
      )}
      {charter && (
        <EditionLink
          {...target}
          mapTarget="charter"
          anchorId="inspect-charter"
          className="charter-link"
        >
          <ScrollText aria-hidden="true" /> <Trans>Group charter</Trans>{" "}
          <ArrowRight aria-hidden="true" />
        </EditionLink>
      )}
    </nav>
  );
}
