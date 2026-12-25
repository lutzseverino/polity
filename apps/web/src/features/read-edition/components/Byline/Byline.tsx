import { Trans } from "@lingui/react/macro";
import type { Byline as Writer } from "../../model/posts";
import { Avatar } from "../Avatar";
import { EditionLink, type LinkNavigation } from "../EditionLink";

export function Byline({
  byline: { author, writerId },
  nav,
}: {
  byline: Writer;
  nav: LinkNavigation;
}) {
  if (!writerId)
    return (
      <span className="backchat-byline">
        <Avatar name={author} />
        <Trans>Guest</Trans>
      </span>
    );
  return (
    <EditionLink
      className="backchat-byline"
      nav={nav}
      page="author"
      id={writerId}
    >
      <Avatar name={author} />
      <span>{author}</span>
    </EditionLink>
  );
}
