import { useLayoutEffect } from "react";

// The edition's styles stay loaded after leaving it, and its dialogs are
// portalled outside .paper. Mark the body instead of asking the stylesheet to
// find the edition: with body:has(), typing one letter restyles every element.
export function useEditionScope() {
  useLayoutEffect(() => {
    const { dataset } = document.body;
    // Escape can restore focus to a pointer-opened control in keyboard mode.
    // Keep that focus for the next Tab, without painting a second button frame.
    function pointer() {
      if (dataset.editionPointer === undefined) dataset.editionPointer = "";
    }
    function keyboard(event: KeyboardEvent) {
      // Typing or moving the caret inside a field is not keyboard navigation.
      if (
        event.key !== "Tab" &&
        event.target instanceof Element &&
        event.target.matches("input,textarea")
      )
        return;
      if (
        event.key === "Tab" ||
        event.key.startsWith("Arrow") ||
        event.key === "Enter" ||
        event.key === " "
      )
        delete dataset.editionPointer;
    }
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("keydown", keyboard, true);
    dataset.readEdition = "";
    document.documentElement.dataset.readEdition = "";
    return () => {
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("keydown", keyboard, true);
      delete dataset.editionPointer;
      delete dataset.readEdition;
      delete document.documentElement.dataset.readEdition;
    };
  }, []);
}

// Scroll padding belongs to the scrolling element. Signal the active layout
// directly so changes within a feed card don't invalidate the whole document.
export function useReadingLayout(layout: "feed" | "detail") {
  useLayoutEffect(() => {
    const { dataset } = document.documentElement;
    dataset.readingLayout = layout;
    return () => {
      delete dataset.readingLayout;
    };
  }, [layout]);
}
