import { useEffect, useRef, useState } from "react";
import type {
  ActivityRequest,
  ActivityService,
  RecordActivity,
} from "../model/activity";

// Preserve order for dependent actions such as publishing and then editing.
// A failed write stays at the head of the queue until an explicit retry.
export function useActivity(service?: ActivityService) {
  const queue = useRef<ActivityRequest[]>([]);
  const active = useRef<AbortController | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");
  useEffect(
    () => () => {
      active.current?.abort();
      active.current = null;
    },
    [],
  );
  async function flush() {
    if (!service || active.current || !queue.current.length) return;
    const controller = new AbortController();
    active.current = controller;
    setStatus("saving");
    try {
      while (queue.current[0]) {
        await service.record(queue.current[0], controller.signal);
        if (controller.signal.aborted) return;
        queue.current.shift();
      }
      setStatus("idle");
    } catch {
      if (!controller.signal.aborted) setStatus("failed");
    } finally {
      if (active.current === controller) active.current = null;
    }
  }
  const record: RecordActivity = (activity) => {
    if (!service) return;
    queue.current.push({ key: crypto.randomUUID(), activity });
    if (status !== "failed") void flush();
  };
  return { record, status, retry: flush };
}
