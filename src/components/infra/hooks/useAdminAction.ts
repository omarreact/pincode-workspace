import { useRef, useState } from "react";
import { postJson } from "@/lib/infra/client-api";

export function useAdminAction() {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function run(path: string, body: unknown, success: string, after?: () => void | Promise<void>) {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true); setError(""); setMessage("");
    try {
      await postJson(path, body);
      setMessage(success);
      await after?.();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Operation failed. Please try again.");
      return false;
    } finally { pending.current = false; setBusy(false); }
  }
  return { busy, error, message, run };
}
