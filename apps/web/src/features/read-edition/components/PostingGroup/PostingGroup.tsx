import { Trans } from "@lingui/react/macro";
import type { Story } from "../../model/ballot";
import { EditionLink, type LinkNavigation } from "../EditionLink";
import { Seal } from "../Seal";

function GroupIdentity({ name }: { name: string }) {
  return (
    <strong>
      <Seal name={name} mono />
      {name}
    </strong>
  );
}

export function PostingGroup({
  group,
  nav,
  posted = true,
}: {
  group: Pick<Story, "groupId" | "group">;
  nav: LinkNavigation;
  posted?: boolean;
}) {
  return (
    <EditionLink
      nav={nav}
      page="group"
      id={group.groupId}
      className="posting-group"
    >
      {posted ? (
        <Trans>
          Posted in <GroupIdentity name={group.group} />
        </Trans>
      ) : (
        <GroupIdentity name={group.group} />
      )}
    </EditionLink>
  );
}
