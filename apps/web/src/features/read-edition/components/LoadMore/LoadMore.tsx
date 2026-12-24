import { useEffect, useRef } from "react";
import { Trans } from "@lingui/react/macro";
import { AppButton } from "@/components/app/AppButton";

export const batchSize = 6;

// Native keyboard activation moves focus into the new batch. Scrolling
// appends to the list without stealing the reader's current position.
export function LoadMore({
  onMore,
  firstNew,
}: {
  onMore: () => void;
  firstNew: string;
}) {
  const trigger = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!trigger.current || typeof IntersectionObserver === "undefined") return;
    const node = trigger.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (
          entry.isIntersecting &&
          node.isConnected &&
          !node.contains(document.activeElement)
        )
          onMore();
      },
      { rootMargin: "100% 0px 320px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [onMore]);
  function loadAndFocus() {
    onMore();
    requestAnimationFrame(() => document.getElementById(firstNew)?.focus());
  }
  return (
    <div ref={trigger} className="more-entries">
      <AppButton className="outline" onClick={loadAndFocus}>
        <Trans>Load more</Trans>
      </AppButton>
    </div>
  );
}
