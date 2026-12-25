import { useLingui } from "@lingui/react/macro";
import type { Byline } from "../../model/posts";
import { FollowButton } from "../FollowButton";

export type WriterActions = Readonly<{
  writerId: string;
  following: string[];
  onFollow: (writerId: string) => void;
}>;

export function FollowAuthor({
  byline: { author, writerId },
  writerId: viewerId,
  following,
  onFollow,
}: WriterActions & { byline: Byline }) {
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
