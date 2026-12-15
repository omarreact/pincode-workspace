import { AlertCircle, Check, RotateCw, X } from "lucide-react";
import { formatBytes } from "@/lib/workspace/transfer";
import type { UploadItem } from "@/lib/workspace/use-upload-queue";

/** Per-file progress for the upload queue. Shows speed, lets people cancel or retry. */
export function UploadTray({ items, onCancel, onRetry, className = "" }: { items: UploadItem[]; onCancel: (key: string) => void; onRetry: (key: string) => void; className?: string }) {
  if (!items.length) return null;
  return (
    <ul className={`space-y-1.5 ${className}`} aria-live="polite">
      {items.map((item) => (
        <li key={item.key} className="rounded-xl border border-line bg-surface px-3 py-2 text-sm shadow-sm">
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
            {item.status === "done" ? <Check className="size-4 text-accent" aria-label="Uploaded" /> : null}
            {item.status === "error" ? (
              <button type="button" onClick={() => onRetry(item.key)} className="grid size-7 place-items-center rounded-full hover:bg-surface-2" aria-label={`Retry ${item.name}`}><RotateCw className="size-4" /></button>
            ) : null}
            {item.status !== "done" ? (
              <button type="button" onClick={() => onCancel(item.key)} className="grid size-7 place-items-center rounded-full hover:bg-surface-2" aria-label={`Cancel ${item.name}`}><X className="size-4" /></button>
            ) : null}
          </div>
          {item.status === "error" ? (
            <p className="mt-1 flex items-start gap-1.5 text-xs text-danger"><AlertCircle className="mt-0.5 size-3.5 shrink-0" />{item.error}</p>
          ) : (
            <>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(item.ratio * 100)}>
                <div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${Math.max(2, Math.round(item.ratio * 100))}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted">
                {item.status === "queued" ? "Waiting" : item.status === "done" ? "Uploaded" : `${Math.round(item.ratio * 100)}% of ${formatBytes(item.size)}${item.bytesPerSecond > 0 ? ` · ${formatBytes(item.bytesPerSecond)}/s` : ""}`}
              </p>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
