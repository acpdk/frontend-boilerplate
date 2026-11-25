import type { ReactNode } from "react";

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="rounded-md border border-line bg-line/30 px-3 py-2 text-sm">
      {children}
    </p>
  );
}
