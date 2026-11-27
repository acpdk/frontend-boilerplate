import type { ButtonHTMLAttributes } from "react";
import { Icon, type IconName } from "./Icon.tsx";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "danger-fill";
  size?: "sm" | "lg";
  block?: boolean;
  pending?: boolean;
}

export const classes = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

export function Button({
  variant = "secondary",
  size,
  block,
  pending = false,
  disabled,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={classes(
        "btn",
        `btn-${variant}`,
        size && `btn-${size}`,
        block && "btn-block",
        pending && "is-loading",
        className,
      )}
    />
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  label: string;
}

export function IconButton({ icon, label, className, ...props }: IconButtonProps) {
  return (
    <button {...props} type="button" aria-label={label} title={label} className={classes("icon-btn", className)}>
      <Icon name={icon} />
    </button>
  );
}
