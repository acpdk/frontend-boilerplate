import { Button as AriaButton, type ButtonProps as AriaButtonProps } from "react-aria-components";

interface ButtonProps extends AriaButtonProps {
  variant?: "primary" | "secondary" | "danger";
}

const variants = {
  primary: "bg-accent text-accent-ink hover:bg-accent/90",
  secondary: "border border-line text-ink hover:bg-line/50",
  danger: "bg-danger text-surface hover:bg-danger/90",
};

export function Button({ variant = "primary", className, ...props }: ButtonProps) {
  return (
    <AriaButton
      {...props}
      className={`inline-flex h-10 items-center justify-center rounded-md px-4 font-medium outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50 ${variants[variant]} ${typeof className === "string" ? className : ""}`}
    />
  );
}
