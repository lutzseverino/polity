import { useCallback, useRef, useState } from "react";

type Status = "idle" | "pending" | "error" | "rejected";

export function useCommunityAction() {
  const [status, setStatus] = useState<Status>("idle");
  const pending = useRef<AbortController | null>(null);
  const cancel = useCallback(() => {
    pending.current?.abort();
    pending.current = null;
    setStatus("idle");
  }, []);

  async function run<T>(request: (signal: AbortSignal) => Promise<T | null>) {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setStatus("pending");
    try {
      const result = await request(controller.signal);
      if (controller.signal.aborted) return;
      setStatus(result === null ? "rejected" : "idle");
      return result;
    } catch {
      if (!controller.signal.aborted) setStatus("error");
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  return { status, cancel, run };
}
