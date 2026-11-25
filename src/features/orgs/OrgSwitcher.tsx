import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { orgsQuery } from "./queries.ts";

const CreateOrgDialog = lazy(() =>
  import("./CreateOrgDialog.tsx").then(({ CreateOrgDialog }) => ({ default: CreateOrgDialog })),
);

const itemStyle =
  "block w-full rounded px-3 py-2 text-left text-sm hover:bg-line/50 focus-visible:outline-2 focus-visible:outline-accent";

export function OrgSwitcher({ currentId }: { currentId: string | undefined }) {
  const { data: orgs } = useSuspenseQuery(orgsQuery);
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = orgs.find((org) => org.id === currentId);

  useEffect(() => {
    if (!open) {
      return;
    }
    const closeOnOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Node && container.current?.contains(event.target))) {
        setOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={container} className="relative">
      <Button variant="secondary" aria-expanded={open} aria-controls={listId} onPress={() => setOpen(!open)}>
        {current ? m.org_current(current.name) : m.org_switch}
      </Button>
      {open && (
        <ul id={listId} className="absolute z-40 mt-1 min-w-56 rounded-md border border-line bg-surface p-1 shadow-lg">
          {orgs.map((org) => (
            <li key={org.id}>
              <Link
                to="/o/$orgId"
                params={{ orgId: org.id }}
                aria-current={org.id === currentId ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={itemStyle}
              >
                {org.name}
              </Link>
            </li>
          ))}
          <li className="mt-1 border-t border-line pt-1">
            <button
              type="button"
              className={itemStyle}
              onClick={() => {
                setOpen(false);
                setCreating(true);
              }}
            >
              {m.org_create_title}
            </button>
          </li>
        </ul>
      )}
      {creating && (
        <Suspense fallback={null}>
          <CreateOrgDialog isOpen onOpenChange={setCreating} />
        </Suspense>
      )}
    </div>
  );
}
