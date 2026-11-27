import { useRouter } from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { m } from "../i18n/messages.ts";
import { classes, IconButton } from "./Button.tsx";

interface PageProps {
  title: string;
  parent: string;
  actions?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}

export function useBack(parent: string): () => void {
  const router = useRouter();
  return () => (router.history.canGoBack() ? router.history.back() : router.history.replace(parent));
}

export function Page({ title, parent, actions, wide, children }: PageProps) {
  const back = useBack(parent);

  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    <section className="page" aria-label={title}>
      <header className="page-bar">
        <IconButton icon="back" label={m.common_back} onClick={back} />
        <h1>{title}</h1>
        {actions}
      </header>
      <div className="page-scroll">
        <div className={classes("page-body", wide && "wide")}>{children}</div>
      </div>
    </section>
  );
}
