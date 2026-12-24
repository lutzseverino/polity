import { useEffect, useRef, useState } from "react";

type NoticeDisplay = "toast" | "announce" | "welcome";

export function useEditionFeedback() {
  const [notice, setNotice] = useState<{
    message: string;
    display: NoticeDisplay;
  }>();
  const noticeTimer = useRef(0);
  useEffect(
    () => () => {
      clearTimeout(noticeTimer.current);
    },
    [],
  );
  function clearNotice() {
    clearTimeout(noticeTimer.current);
    setNotice(undefined);
  }
  useEffect(() => {
    if (notice?.display !== "welcome") return;
    // Keep the confirmation clear of the reader's next pointer or keyboard action.
    window.addEventListener("pointerdown", clearNotice, true);
    window.addEventListener("keydown", clearNotice, true);
    return () => {
      window.removeEventListener("pointerdown", clearNotice, true);
      window.removeEventListener("keydown", clearNotice, true);
    };
  }, [notice]);
  // Newly posted content is already visible at the focus target.
  function say(message: string, display: NoticeDisplay = "toast") {
    clearTimeout(noticeTimer.current);
    setNotice({ message, display });
    noticeTimer.current = window.setTimeout(
      clearNotice,
      display === "welcome" ? 2200 : 2400,
    );
  }
  return { notice, say, clearNotice };
}
