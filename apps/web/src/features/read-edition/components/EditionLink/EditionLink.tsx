import type { LinkTarget } from "../../model/navigation";
import type { ReactNode } from "react";
import { AppButton } from "@/components/app/AppButton";
import { type Destination } from "../../model/editionLinks";
import type { Edition } from "../../hooks/useEdition";

export type LinkNavigation = Pick<
  Edition["nav"],
  "href" | "openPage" | "canLink"
> &
  Pick<Partial<Edition["nav"]>, "guestReply">;
export type ItemLink = {
  nav: LinkNavigation;
  page: Destination;
  id: number | string;
};
type Props = {
  children: ReactNode;
  className?: string;
  anchorId?: string;
  "aria-current"?: "page" | "location";
  "aria-describedby"?: string;
} & LinkTarget &
  (ItemLink | { nav: LinkNavigation; page: "groups" | "backchat"; id?: never });

// Keep native navigation for new tabs and the browser's copy-link menu.
export function EditionLink({
  nav,
  page,
  id,
  anchorId,
  replyId,
  postView,
  groupView,
  mapTarget,
  office,
  className = "",
  ...props
}: Props) {
  const target = { replyId, groupView, mapTarget, office, postView };
  if (id !== undefined && !nav.canLink(page, id, replyId))
    return (
      <AppButton
        {...props}
        id={anchorId}
        className={className}
        onClick={(event) =>
          nav.openPage(page, id, {
            origin: event.currentTarget,
            ...target,
            localReply: replyId !== undefined,
          })
        }
      />
    );
  return (
    <a
      {...props}
      id={anchorId}
      href={nav.href(page, id, target)}
      className={`edition-link ${className}`}
      onClick={(event) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        nav.openPage(page, id, {
          origin: event.currentTarget,
          ...target,
        });
      }}
    />
  );
}
