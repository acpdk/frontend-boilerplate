import { type ReactNode, useEffect } from "react";
import { Wordmark } from "./Wordmark.tsx";

interface GateProps {
  title: string;
  lead?: string | undefined;
  children?: ReactNode;
  footer?: ReactNode;
}

export function Gate({ title, lead, children, footer }: GateProps) {
  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    <main className="screen gate">
      <div className="gate-inner">
        <Wordmark />
        <h1 className="display">{title}</h1>
        {lead && <p className="lead">{lead}</p>}
        {children}
        {footer && <div className="stack">{footer}</div>}
      </div>
    </main>
  );
}
