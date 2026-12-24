// Count Unicode code points in the original text, before trimming.
export function measureText(value: string, limit: number) {
  const length = Array.from(value).length;
  return { length, limit, excess: Math.max(0, length - limit) };
}

export type WritingCount = ReturnType<typeof measureText>;

export function measureName(value: string, kind: "pen" | "group") {
  return measureText(value, kind === "pen" ? 24 : 42);
}

export function measurePost(draft: { title: string; body: string }) {
  const title = measureText(draft.title, 100);
  const body = measureText(draft.body, 5000);
  return {
    title,
    body,
    ready: Boolean(draft.body.trim()) && !title.excess && !body.excess,
  };
}

export function measureReply(value: string) {
  const count = measureText(value, 350);
  return { ...count, ready: Boolean(value.trim()) && !count.excess };
}
