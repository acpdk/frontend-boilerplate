import { Fragment, type ReactNode } from "react";
import { useLocale } from "./messages.ts";

export function Localized({ children }: { children: ReactNode }) {
  return <Fragment key={useLocale()}>{children}</Fragment>;
}
