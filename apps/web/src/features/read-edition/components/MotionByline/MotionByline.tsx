import { Avatar } from "../Avatar";
import { Trans, useLingui } from "@lingui/react/macro";
import { AppButton } from "@/components/app/AppButton";
import { AppText } from "@/components/app/AppText";
import type { Edition } from "../../hooks/useEdition";
import type { Story } from "../../model/ballot";
import { RelativeTime } from "../RelativeTime";

export function MotionByline({
  story,
  nav,
  filed,
}: {
  story: Story;
  nav: Pick<Edition["nav"], "show">;
  filed?: boolean;
}) {
  const { t } = useLingui();
  const number = <Trans>Motion № {story.id}</Trans>;
  const label = t`Official motion № ${story.id}`;
  return (
    <AppText as="small" variant="editionNote" className="motion-byline">
      <Avatar name={story.author} />
      {story.author} · <RelativeTime createdAt={story.createdAt} /> ·{" "}
      {story.status === "Open" ? (
        <AppButton
          className="motion-number"
          id={`filing-${story.id}`}
          aria-label={label}
          title={label}
          aria-haspopup="dialog"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            nav.show("filing", story.id);
          }}
        >
          {number}
        </AppButton>
      ) : (
        number
      )}
      {filed && (
        <>
          {" "}
          · <Trans>Filed</Trans>
        </>
      )}
    </AppText>
  );
}
