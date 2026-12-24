import { useState } from "react";

export type EditDraft<T> = {
  draft: T | undefined;
  target: string;
  edit: (draft: T, dirty: boolean) => void;
  cancel: () => void;
};

// Each post or thread has its own editor. A cleared field can be dirty even
// when validation prevents saving it, and an untouched editor is safe to close.
export function useEditDrafts<T>(page: "post" | "story", field: string) {
  const [edits, setEdits] = useState(
    () => new Map<number, { draft: T; dirty: boolean }>(),
  );
  const target = (id: number) => `draft-${field}-${id}`;
  function discard(id: number) {
    setEdits((current) => {
      const next = new Map(current);
      next.delete(id);
      return next;
    });
  }
  function forItem(id: number): EditDraft<T> {
    return {
      draft: edits.get(id)?.draft,
      target: target(id),
      edit: (draft, dirty) =>
        setEdits((current) => new Map(current).set(id, { draft, dirty })),
      cancel: () => discard(id),
    };
  }
  const pending = Array.from(edits).find(([, edit]) => edit.dirty);
  return {
    forItem,
    discard,
    clear: () => setEdits(new Map()),
    pendingEdit: pending
      ? { page, id: pending[0], target: target(pending[0]) }
      : undefined,
  };
}
