import type { ChangeEvent } from "react";

interface SelectFieldProps {
  label: string;
  name: string;
  options: readonly { value: string; label: string }[];
  defaultValue?: string | undefined;
  isDisabled?: boolean | undefined;
  hideLabel?: boolean | undefined;
  onChange?: ((value: string) => void) | undefined;
}

export function SelectField({ label, name, options, defaultValue, isDisabled, hideLabel, onChange }: SelectFieldProps) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      <span className={hideLabel ? "sr-only" : undefined}>{label}</span>
      <select
        name={name}
        defaultValue={defaultValue}
        disabled={isDisabled}
        onChange={(event: ChangeEvent<HTMLSelectElement>) => onChange?.(event.target.value)}
        className="h-10 rounded-md border border-line bg-surface px-3 font-normal disabled:opacity-60"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
