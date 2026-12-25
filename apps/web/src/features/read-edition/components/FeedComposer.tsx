import { usePhoneLayout } from "../hooks/useEditionLayout";
import { useLingui } from "@lingui/react/macro";
import { PenLine } from "lucide-react";
import { AppButton } from "@/components/app/AppButton";
import type { Edition } from "../hooks/useEdition";
import { CreationModes } from "./CreationModes";
import { Letterhead } from "./Letterhead";
import { MotionFolio } from "./MotionFolio";

export type ComposerModel = Pick<
  Edition,
  | "write"
  | "writePost"
  | "draft"
  | "reason"
  | "paperLaunch"
  | "writingMode"
  | "choose"
> & {
  community: Pick<Edition["community"], "hasDraft" | "draftPost" | "name">;
};

export function FeedComposer({ edition }: { edition: ComposerModel }) {
  const { t } = useLingui();
  const mobile = usePhoneLayout();
  if (mobile) return null;
  const {
    draft,
    reason,
    community: { draftPost, hasDraft },
  } = edition;
  const hasMotion = Boolean(draft || reason);
  const { writingMode: mode, choose } = edition;
  const motion = mode === "motion";
  const article = !motion && Boolean(draftPost.title.trim());
  const label = motion
    ? hasMotion
      ? t`Continue motion`
      : t`New motion`
    : hasDraft
      ? t`Continue your post`
      : t`Write a post`;
  const prompt = motion
    ? draft || t`What should we vote on?`
    : draftPost.title ||
      draftPost.body ||
      (draftPost.linked !== undefined
        ? t`Write about motion № ${draftPost.linked}`
        : t`What’s on your mind?`);
  return (
    <div className="feed-composer">
      <CreationModes
        mode={mode}
        onChange={choose}
        hasMotion={hasMotion}
        hasPost={hasDraft}
      />
      <AppButton
        className="draft-window"
        id="start-writing"
        aria-haspopup="dialog"
        aria-label={label}
        onClick={(event) => {
          if (edition.community.name)
            edition.paperLaunch.launch(event.currentTarget);
          if (motion) edition.write();
          else edition.writePost();
        }}
      >
        <span
          key={mode}
          className="draft-preview"
          data-kind={article ? "article" : mode}
        >
          {motion ? (
            <MotionFolio />
          ) : article ? (
            <span className="draft-rubric">{t`Article`}</span>
          ) : (
            <Letterhead />
          )}
          <span className="draft-line">
            <span>{prompt}</span>
            <PenLine aria-hidden="true" />
          </span>
        </span>
      </AppButton>
    </div>
  );
}
