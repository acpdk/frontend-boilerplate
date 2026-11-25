import { Checkbox, CheckboxGroup, Label } from "react-aria-components";

interface CheckboxListProps {
  label: string;
  name: string;
  options: readonly { value: string; label: string }[];
  defaultValue?: readonly string[] | undefined;
  isDisabled?: boolean | undefined;
}

export function CheckboxList({ label, name, options, defaultValue = [], isDisabled }: CheckboxListProps) {
  return (
    <CheckboxGroup
      name={name}
      defaultValue={[...defaultValue]}
      isDisabled={isDisabled ?? false}
      className="flex flex-col gap-2"
    >
      <Label className="text-sm font-medium">{label}</Label>
      {options.map((option) => (
        <Checkbox key={option.value} value={option.value} className="group flex items-center gap-2 text-sm">
          <span className="flex size-4 items-center justify-center rounded border border-line group-data-selected:border-accent group-data-selected:bg-accent group-data-focus-visible:outline-2 group-data-focus-visible:outline-accent">
            <svg
              viewBox="0 0 12 12"
              aria-hidden="true"
              className="hidden size-3 fill-none stroke-accent-ink stroke-2 group-data-selected:block"
            >
              <path d="M2 6l3 3 5-6" />
            </svg>
          </span>
          {option.label}
        </Checkbox>
      ))}
    </CheckboxGroup>
  );
}
