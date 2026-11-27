import type { ReactNode } from "react";
import { Icon } from "./Icon.tsx";

const tones = {
  info: ["banner", "info"],
  ok: ["banner banner-ok", "check"],
  warn: ["banner banner-warn", "alert"],
} as const;

export function Notice({ tone = "info", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  const [className, icon] = tones[tone];
  return (
    <div role="status" className={className}>
      <Icon name={icon} />
      <span>{children}</span>
    </div>
  );
}

export function Alert({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="banner banner-danger">
      <Icon name="alert" />
      <span>{children}</span>
    </div>
  );
}
