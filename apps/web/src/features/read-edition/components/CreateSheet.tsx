import { useLayoutEffect } from "react";

import { useLingui } from "@lingui/react/macro";
import { Trash2 } from "lucide-react";
import { AppButton } from "@/components/app/AppButton";
import type { Edition } from "../hooks/useEdition";
import { useEditorSize } from "../hooks/usePaperLaunch";
import { EditionDestination } from "./EditionDestination";
import { CreationModes } from "./CreationModes";

export function CreateSheet({ edition }: { edition: Edition }) {
  const { t } = useLingui();
  const { editor, openPage, show, focusDraft } = edition.nav;
  const posting = editor === "writer";
  const { frame, beforeSwitch } = useEditorSize(posting);
  const { unfold } = edition.paperLaunch;
  useLayoutEffect(() => unfold(frame.current), [frame, unfold]);
  const hasMotion = Boolean(edition.draft || edition.reason);
  const hasPost = edition.community.hasDraft;

  return (
    <div ref={frame} className="creation-frame">
      <div key={editor} ref={focusDraft} className="creation-sheet">
        <CreationModes
          mode={posting ? "post" : "motion"}
          onChange={(mode) => {
            beforeSwitch();
            edition.choose(mode);
            if (mode === "post") edition.writePost();
            else if (
              !hasMotion &&
              !edition.council &&
              edition.nav.page === "group"
            )
              edition.write();
            else openPage("write");
          }}
          hasMotion={hasMotion}
          hasPost={hasPost}
        >
          {(posting ? hasPost : hasMotion) && (
            <AppButton
              className="discard-proposal"
              aria-label={t`Discard draft`}
              onClick={() => show("discardDraft")}
            >
              <Trash2 />
            </AppButton>
          )}
        </CreationModes>
        <EditionDestination
          edition={edition}
          view={posting ? "writer" : "write"}
        />
      </div>
    </div>
  );
}
