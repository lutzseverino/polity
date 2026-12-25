import { Trans } from "@lingui/react/macro";
import { AppText } from "@/components/app/AppText";
import type { Byline as Writer } from "../../model/posts";
import { Byline } from "../Byline";
import type { LinkNavigation } from "../EditionLink";
import { FollowAuthor, type WriterActions } from "../FollowAuthor";

export function WriterDirectory({
  authors,
  nav,
  ...writer
}: WriterActions & { authors: Writer[]; nav: LinkNavigation }) {
  return (
    <section className="backchat-directory" aria-labelledby="bylines-heading">
      <AppText as="h3" id="bylines-heading" variant="edition">
        <Trans>Bylines</Trans>
      </AppText>
      <AppText variant="edition">
        <Trans>Pick a writer to read their posts.</Trans>
      </AppText>
      {authors.map((byline) => (
        <div key={byline.writerId}>
          <Byline byline={byline} nav={nav} />
          <FollowAuthor byline={byline} {...writer} />
        </div>
      ))}
    </section>
  );
}
