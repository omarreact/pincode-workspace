import { InlineLoader, PageLoader } from "./preloader";
import * as Dialog from "@radix-ui/react-dialog";
import { clsx, type ClassValue } from "clsx";
import { X } from "lucide-react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { twMerge } from "tailwind-merge";

// Shared with non-component callers. Kept here so buttons and badges use one class helper.
// eslint-disable-next-line react-refresh/only-export-components
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const buttonStyles = {
  primary: "pin-btn-primary",
  outline: "border border-line bg-surface text-ink hover:bg-surface-2",
  ghost: "text-ink hover:bg-surface-2",
  danger: "bg-danger text-danger-fg hover:opacity-90",
};

export function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonStyles }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50",
        buttonStyles[variant],
        className,
      )}
      {...props}
    />
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium text-ink">{label}</span>
      {children}
    </label>
  );
}

const control = "h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none transition-colors focus:border-accent";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  // Placeholder-only fields still need a name for screen readers.
  const named = props["aria-label"] || props["aria-labelledby"] || props.id || props.type === "hidden" ? undefined : props.placeholder;
  return <input className={cn(control, props.className)} aria-label={named} {...props} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("min-h-24 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-accent", props.className)} {...props} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  // Unlabelled selects (filters, pickers) get their first option as a name, e.g. "All projects".
  const nameIt = (el: HTMLSelectElement | null) => {
    if (!el || el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.id || el.closest("label")) return;
    const first = el.options[0]?.text?.trim();
    if (first) el.setAttribute("aria-label", first);
  };
  return <select className={cn(control, className)} {...props} ref={nameIt} />;
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "danger" | "ok" | "warn";
}) {
  const tones = {
    neutral: "bg-surface-2 text-muted",
    accent: "bg-accent-soft text-accent",
    danger: "bg-danger-soft text-danger",
    ok: "bg-ok-soft text-ok",
    warn: "bg-warn-soft text-warn",
  };
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", tones[tone])}>{children}</span>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function priorityTone(priority: string): "neutral" | "accent" | "danger" | "ok" | "warn" {
  if (priority === "critical") return "danger";
  if (priority === "high") return "warn";
  if (priority === "medium") return "accent";
  return "neutral";
}

// eslint-disable-next-line react-refresh/only-export-components
export function statusTone(status: string): "neutral" | "accent" | "danger" | "ok" | "warn" {
  if (status === "completed" || status === "active" || status === "steady" || status === "ready") return "ok";
  if (status === "blocked" || status === "at-risk" || status === "overdue") return "danger";
  if (status === "on_hold" || status === "paused" || status === "in_review" || status === "testing") return "warn";
  if (status === "in_progress") return "accent";
  return "neutral";
}

export function Modal({
  open,
  title,
  onClose,
  children,
  wide = false,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40" />
        <Dialog.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-50 max-h-[85vh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-line bg-surface p-5 shadow-card",
            wide ? "max-w-3xl" : "max-w-lg",
          )}
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
            <Dialog.Close className="rounded-full p-1 text-muted hover:bg-surface-2" aria-label="Close">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-accent/30 bg-white/60 px-6 py-10 text-center">
      <h3 className="font-semibold">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted">{body}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Page({
  title,
  lede,
  actions,
  children,
}: {
  title: string;
  lede?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-5">
      <header className="pin-hero flex flex-wrap items-end justify-between gap-4 rounded-2xl px-5 py-6 md:px-8 md:py-8">
        <div className="relative min-w-0">
          <h1 className="text-3xl font-extrabold text-white md:text-4xl">{title}</h1>
          {lede ? <p className="mt-2 max-w-2xl text-sm text-white/75 md:text-base">{lede}</p> : null}
        </div>
        {actions ? <div className="relative flex flex-wrap gap-2">{actions}</div> : null}
      </header>
      {children}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("glass rounded-xl p-4", className)}>{children}</section>;
}

export function Spinner() {
  return <InlineLoader />;
}

export function SkeletonPage() {
  return <PageLoader />;
}
