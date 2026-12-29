import type { ReactNode } from "react";

export function Panel({ title, children, action }: {
  title: string; children: ReactNode; action?: ReactNode
}) {
  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <header className="flex items-center justify-between gap-2 px-6 py-5 border-b border-slate-100">
      <h2 className="font-semibold text-lg">{title}</h2>{action}
    </header>
    {children}
  </section>;
}
