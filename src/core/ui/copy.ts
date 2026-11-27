import { m } from "../i18n/messages.ts";
import { toast } from "./Toast.tsx";

export function copyText(text: string): void {
  navigator.clipboard.writeText(text).then(
    () => toast(m.common_copied),
    () => toast(m.common_copy_failed, { error: true }),
  );
}
