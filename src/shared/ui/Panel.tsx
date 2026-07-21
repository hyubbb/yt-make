import type { ReactNode } from "react";

type PanelProps = {
  readonly title: string;
  readonly description?: string;
  readonly children: ReactNode;
};

export const Panel = ({ title, description, children }: PanelProps) => (
  <section className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-panel)]">
    <div className="border-b border-[var(--border-subtle)] px-4 py-3">
      <h2 className="text-[15px] font-[590] leading-tight text-[var(--text-primary)]">{title}</h2>
      {description === undefined ? null : <p className="mt-1 text-[12px] leading-snug text-[var(--text-muted)]">{description}</p>}
    </div>
    <div className="p-4">{children}</div>
  </section>
);
