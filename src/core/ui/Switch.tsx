import { type InputHTMLAttributes, type ReactNode, useId } from "react";
import { Setting } from "./Group.tsx";

interface SwitchRowProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: ReactNode;
}

export function SwitchRow({ label, hint, ...props }: SwitchRowProps) {
  const id = useId();
  return (
    <Setting label={label} hint={hint} htmlFor={id}>
      <span className="switch">
        <input {...props} id={id} type="checkbox" role="switch" />
      </span>
    </Setting>
  );
}
