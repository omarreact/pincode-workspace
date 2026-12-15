import { useCallback, useEffect, useRef, useState } from "react";
import { errText } from "./format";
import { uploadInChunks, type UploadStats } from "./transfer";

export type UploadItem = {
  key: string;
  name: string;
  size: number;
  status: "queued" | "uploading" | "done" | "error";
  ratio: number;
  bytesPerSecond: number;
  error?: string;
};

type Meta = Parameters<typeof uploadInChunks>[1];
type Job = { key: string; file: File; meta: Meta; onDone: (uploaded: { id: string }, file: File) => Promise<void> | void };

const FILES_AT_ONCE = 2;

/**
 * A small upload queue: several files at once, per-file progress and speed, cancel and retry.
 * `onDone` runs after each file is saved (for example to post it in a chat).
 */
export function useUploadQueue() {
  const [items, setItems] = useState<UploadItem[]>([]);
  const jobs = useRef(new Map<string, Job>());
  const waiting = useRef<string[]>([]);
  const running = useRef(new Map<string, AbortController>());
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const active = running.current;
    return () => {
      mounted.current = false;
      for (const controller of active.values()) controller.abort();
    };
  }, []);

  const patch = useCallback((key: string, change: Partial<UploadItem>) => {
    if (!mounted.current) return;
    setItems((list) => list.map((item) => (item.key === key ? { ...item, ...change } : item)));
  }, []);

  const pump = useCallback(() => {
    while (running.current.size < FILES_AT_ONCE && waiting.current.length > 0) {
      const key = waiting.current.shift();
      const job = key ? jobs.current.get(key) : undefined;
      if (!key || !job) continue;
      const controller = new AbortController();
      running.current.set(key, controller);
      patch(key, { status: "uploading", ratio: 0, error: undefined });
      void (async () => {
        try {
          const uploaded = await uploadInChunks(
            job.file,
            job.meta,
            (ratio: number, stats?: UploadStats) => patch(key, { ratio, bytesPerSecond: stats?.bytesPerSecond ?? 0 }),
            { signal: controller.signal },
          );
          await job.onDone(uploaded, job.file);
          patch(key, { status: "done", ratio: 1, bytesPerSecond: 0 });
          jobs.current.delete(key);
          setTimeout(() => {
            if (mounted.current) setItems((list) => list.filter((item) => item.key !== key));
          }, 2500);
        } catch (error) {
          if ((error as { name?: string }).name === "AbortError") {
            if (mounted.current) setItems((list) => list.filter((item) => item.key !== key));
            jobs.current.delete(key);
          } else {
            patch(key, { status: "error", error: errText(error), bytesPerSecond: 0 });
          }
        } finally {
          running.current.delete(key);
          pump();
        }
      })();
    }
  }, [patch]);

  const add = useCallback(
    (files: File[], meta: Meta, onDone: Job["onDone"] = () => undefined) => {
      const fresh: UploadItem[] = [];
      for (const file of files) {
        const key = `up${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
        jobs.current.set(key, { key, file, meta, onDone });
        waiting.current.push(key);
        fresh.push({ key, name: file.name, size: file.size, status: "queued", ratio: 0, bytesPerSecond: 0 });
      }
      if (fresh.length) setItems((list) => [...list, ...fresh]);
      pump();
    },
    [pump],
  );

  const cancel = useCallback((key: string) => {
    const controller = running.current.get(key);
    if (controller) {
      controller.abort();
      return;
    }
    waiting.current = waiting.current.filter((item) => item !== key);
    jobs.current.delete(key);
    setItems((list) => list.filter((item) => item.key !== key));
  }, []);

  const retry = useCallback(
    (key: string) => {
      if (!jobs.current.has(key)) return;
      patch(key, { status: "queued", ratio: 0, error: undefined });
      waiting.current.push(key);
      pump();
    },
    [patch, pump],
  );

  const active = items.some((item) => item.status === "queued" || item.status === "uploading");
  return { items, add, cancel, retry, active };
}
