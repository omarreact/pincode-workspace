import { InlineLoader, PageLoader } from "./preloader";
import * as Dialog from "@radix-ui/react-dialog";
import { clsx, type ClassValue } from "clsx";
import { ArrowRight, Check, Copy, Download, ExternalLink, FlaskConical, Link2, LogOut, Pencil, Plus, RefreshCw, Search, Send, Trash2, Undo2, Upload, X, type LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { twMerge } from "tailwind-merge";

// Shared with non-component callers. Kept here so buttons and badges use one class helper.
// eslint-disable-next-line react-refresh/only-export-components
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Text-only buttons get a matching icon so every action reads at a glance.
const ICON_RULES: Array<[RegExp, LucideIcon]> = [
  [/^(new|add|create|invite|start)\b/i, Plus],
  [/^(export|download)\b/i, Download],
  [/^(import|upload|attach)\b/i, Upload],
  [/^(delete|remove|discard)\b/i, Trash2],
  [/^(edit|rename|change)\b/i, Pencil],
  [/^(save|update|apply|confirm|done)\b/i, Check],
  [/^(cancel|close|dismiss)\b/i, X],
  [/^(send|post|reply|share)\b/i, Send],
  [/^(copy)\b/i, Copy],
  [/^(refresh|reload|retry|replay|try again)\b/i, RefreshCw],
  [/^(restore|undo)\b/i, Undo2],
  [/^(search|find)\b/i, Search],
  [/^(connect|link)\b/i, Link2],
  [/^(test)\b/i, FlaskConical],
  [/^(open|view|go to)\b/i, ExternalLink],
  [/^(sign out|log out)\b/i, LogOut],
  [/^(sign in|log in|continue)\b/i, ArrowRight],
];
function iconFor(label: string): LucideIcon | null {
  const text = label.trim();
  for (const [rule, icon] of ICON_RULES) if (rule.test(text)) return icon;
  return null;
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
  const { children, ...rest } = props;
  const Icon = typeof children === "string" ? iconFor(children) : null;
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50",
        buttonStyles[variant],
        className,
      )}
      {...rest}
    >
      {Icon ? <Icon className="size-4 shrink-0" aria-hidden /> : null}
      {children}
    </button>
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
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/35 backdrop-blur-sm" />
        <Dialog.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-50 max-h-[85vh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-line bg-surface p-6 shadow-2xl",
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
      <header className="flex flex-wrap items-end justify-between gap-4 pb-1">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold text-ink md:text-5xl">{title}</h1>
          {lede ? <p className="mt-2 max-w-2xl text-sm text-muted md:text-base">{lede}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </header>
      {children}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("glass rounded-xl p-5", className)}>{children}</section>;
}

export function Spinner() {
  return <InlineLoader />;
}

export function SkeletonPage() {
  return <PageLoader />;
}
