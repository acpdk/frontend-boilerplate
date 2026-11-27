import { createElement } from "react";
import { type IconName, icons } from "./dk/icons.ts";

export type { IconName };

export function Icon({ name }: { name: IconName }) {
  return createElement(
    "svg",
    { viewBox: "0 0 24 24", "aria-hidden": true },
    ...icons[name].map(([tag, props]: readonly [string, Readonly<Record<string, string>>]) =>
      createElement(tag, props),
    ),
  );
}
