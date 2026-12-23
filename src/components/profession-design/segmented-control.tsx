"use client";

import styles from "./profession-design.module.css";

type SegmentedControlProps<T extends string> = {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  variant?: "unit" | "period" | "gender";
};

export function SegmentedControl<T extends string>({ label, value, options, onChange, variant = "period" }: SegmentedControlProps<T>) {
  return (
    <div className={`${styles.segmented} ${styles[variant]}`} role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}
