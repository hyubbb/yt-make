import type { ReactNode } from "react";

type FieldProps = {
  readonly label: string;
  readonly children: ReactNode;
};

export const Field = ({ label, children }: FieldProps) => (
  <label className="grid gap-2 text-[12px] font-[510] text-[var(--text-secondary)]">
    <span>{label}</span>
    {children}
  </label>
);
