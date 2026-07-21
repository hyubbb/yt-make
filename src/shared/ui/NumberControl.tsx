import { Field } from "./Field.js";

type NumberControlProps = {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly onChange: (value: number) => void;
};

export const NumberControl = ({ label, value, min, max, step = 1, onChange }: NumberControlProps) => (
  <Field label={label}>
    <div className="grid grid-cols-[1fr_72px] gap-2">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
        className="accent-[var(--accent)]"
      />
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
        className="w-full rounded-md border border-[var(--border-default)] bg-[rgba(255,255,255,0.03)] px-2 py-1 text-[12px] text-[var(--text-primary)]"
      />
    </div>
  </Field>
);
