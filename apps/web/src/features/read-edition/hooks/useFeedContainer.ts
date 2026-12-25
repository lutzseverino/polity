import { useCallback, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};

// A hidden feed would still own its IDs, including #reading. Keep its portal
// detached while reading a detail, and reattach before layout restores focus.
export function useFeedContainer() {
  const client = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [container] = useState(() => {
    if (typeof document === "undefined") return null;
    const element = document.createElement("div");
    element.style.display = "contents";
    return element;
  });
  const mount = useCallback(
    (slot: HTMLDivElement | null) => {
      if (!slot || !container) return;
      slot.append(container);
      return () => container.remove();
    },
    [container],
  );
  return { container: client ? container : null, mount };
}
