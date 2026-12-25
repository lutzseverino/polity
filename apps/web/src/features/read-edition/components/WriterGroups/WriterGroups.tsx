import type { EditionData } from "../../model/community";
import { officeId } from "../../model/institutions";
import { EditionLink, type LinkNavigation } from "../EditionLink";
import { Insignia } from "../Insignia";
import { PostingGroup } from "../PostingGroup";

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
