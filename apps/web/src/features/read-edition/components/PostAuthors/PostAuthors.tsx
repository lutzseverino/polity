import { Trans, useLingui } from "@lingui/react/macro";

import { AppText } from "@/components/app/AppText";

import type { Byline as Writer } from "../../model/posts";
import type { Story } from "../../model/ballot";
import type { EditionData } from "../../model/community";
import { Seal } from "../../edition/brand";
import { officeId } from "../../model/institutions";
import { Insignia } from "../Insignia";
import { FollowButton } from "../FollowButton";
import { Avatar } from "../Avatar";
import { EditionLink, type LinkNavigation } from "../EditionLink";

export type WriterActions = Readonly<{
  writerId: string;
  following: string[];
  onFollow: (writerId: string) => void;
}>;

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

export function FollowAuthor({
  byline: { author, writerId },
  writerId: viewerId,
  following,
  onFollow,
}: WriterActions & { byline: Writer }) {
  const { t } = useLingui();
  if (!writerId || writerId === viewerId) return null;
  const followed = following.includes(writerId);
  return (
    <FollowButton
      label={followed ? t`Following ${author}` : t`Follow ${author}`}
      followed={followed}
      onFollow={() => onFollow(writerId)}
    />
  );
}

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

export function WriterGroups({
  writerId,
  posts,
  stories,
  charters,
  nav,
}: Pick<EditionData, "posts" | "stories" | "charters"> & {
  writerId: string;
  nav: LinkNavigation;
}) {
  const posted = new Set(posts.map((post) => post.groupId));
  const groups = new Map(stories.map((story) => [story.groupId, story]));
  const links = Array.from(groups, ([id, group]) => {
    const offices = charters?.[id]?.institutions?.flatMap((body) =>
      body.offices.filter((office) => office.writerId === writerId),
    );
    if (!posted.has(id) && !offices?.length) return null;
    return (
      <li key={id}>
        <PostingGroup group={group} nav={nav} posted={posted.has(id)} />
        {offices?.map((office) => (
          <EditionLink
            key={officeId(office)}
            nav={nav}
            page="group"
            id={id}
            className="group-office-link"
            groupView="government"
            office={officeId(office)}
            anchorId={`byline-${id}-${officeId(office)}`}
          >
            <Insignia mark={office.insignia} />
            <strong>
              {office.role}
              <span className="sr-only"> · {group.group}</span>
            </strong>
          </EditionLink>
        ))}
      </li>
    );
  });
  return links.some(Boolean) ? (
    <ul className="writer-groups">{links}</ul>
  ) : null;
}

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
