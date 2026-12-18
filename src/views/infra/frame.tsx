import type { ReactNode } from "react";

/** Page heading used by the ported admin pages (their own sidebars are replaced by the workspace shell). */
export function InfraPage({ eyebrow, title, lede, icon, children, back }: { eyebrow: string; title: string; lede?: string; icon?: ReactNode; children: ReactNode; back?: ReactNode }) {
  return <main className="min-w-0 rounded-2xl bg-[#f8faf8] px-4 py-6 text-[#101714] sm:px-8 sm:py-7">
    <div className="mx-auto min-w-0 max-w-[1450px]">
      {back}
      <div className="flex flex-wrap items-center gap-4 pb-8 pt-2">
        {icon && <div className="grid h-14 w-14 place-items-center rounded-2xl border border-[#bfe5cd] bg-[#e6f7ee] text-[#008f64]">{icon}</div>}
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[#007b55]">{eyebrow}</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-4xl">{title}</h1>
          {lede && <p className="mt-2 text-sm text-[#66766d]">{lede}</p>}
        </div>
      </div>
      {children}
    </div>
  </main>;
}
