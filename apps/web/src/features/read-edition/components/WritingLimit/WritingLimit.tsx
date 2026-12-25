import { useEffect } from "react";
import { Plural } from "@lingui/react/macro";

import { AppText } from "@/components/app/AppText";

import type { WritingCount } from "../../model/writing";

export function WritingLimit({
  id,
  count: { length, limit, excess },
  showCount = true,
}: {
  id: string;
  count: WritingCount;
  showCount?: boolean;
}) {
  const over = excess > 0;
  // A large paste can push the correction just beyond the viewport. Only
  // reveal it on crossing the limit, without moving focus or the caret.
  useEffect(() => {
    if (!over) return;
    const frame = requestAnimationFrame(() => {
      const describedBy =
        document.activeElement?.getAttribute("aria-describedby");
      if (describedBy?.split(/\s+/).includes(id))
        document.getElementById(id)?.scrollIntoView?.({ block: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
  }, [id, over]);
  const message = (
    <span
      role="status"
      aria-atomic="true"
      id={showCount ? undefined : id}
      className={showCount ? undefined : "limit-message"}
    >
      {over && (
        <Plural
          value={excess}
          one="Remove 1 character to continue."
          other="Remove # characters to continue."
        />
      )}
    </span>
  );
  // The paper composer already prints the count beside the field label.
  if (!showCount) return message;
  return (
    <AppText
      as="div"
      variant="edition"
      className="writing-limit"
      data-over={over}
      id={id}
    >
      {message}{" "}
      <span>
        {length} / {limit}
      </span>
    </AppText>
  );
}
