import { Activity, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useFeedContainer } from "../hooks/useFeedContainer";

export function FeedSlot({
  visible,
  children,
}: {
  visible: boolean;
  children: ReactNode;
}) {
  const { container, mount } = useFeedContainer();
  if (!container) return visible ? children : null;
  return (
    <>
      {visible && <div ref={mount} style={{ display: "contents" }} />}
      {createPortal(
        <Activity mode={visible ? "visible" : "hidden"}>{children}</Activity>,
        container,
      )}
    </>
  );
}
