import { useSuspenseQuery } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import { m } from "#src/core/i18n/messages.ts";
import { ChooseDialog } from "#src/core/ui/Choose.tsx";
import { Icon } from "#src/core/ui/Icon.tsx";
import { orgsQuery } from "./queries.ts";

const CreateOrgDialog = lazy(() =>
  import("./CreateOrgDialog.tsx").then(({ CreateOrgDialog }) => ({ default: CreateOrgDialog })),
);

export function OrgSwitcher({ currentId }: { currentId: string | undefined }) {
  const router = useRouter();
  const { data: orgs } = useSuspenseQuery(orgsQuery);
  const [open, setOpen] = useState<"choose" | "create">();
  const current = orgs.find((org) => org.id === currentId);

  return (
    <>
      <button
        type="button"
        className="nav-item"
        aria-haspopup="dialog"
        aria-label={current ? m.org_current(current.name) : m.org_switch}
        onClick={() => setOpen("choose")}
      >
        <b className="avatar avatar-sm" aria-hidden="true">
          {(current?.name ?? "?").slice(0, 1)}
        </b>
        <span>{current?.name ?? m.org_switch}</span>
        <Icon name="down" />
      </button>
      {open === "choose" && (
        <ChooseDialog
          title={m.org_switch}
          options={orgs.map((org) => ({ value: org.id, label: org.name }))}
          value={currentId}
          onChoose={(orgId) => router.navigate({ to: "/o/$orgId", params: { orgId } })}
          onClose={() => setOpen(undefined)}
        >
          <button type="button" className="option" onClick={() => setOpen("create")}>
            <Icon name="plus" />
            <span className="grow">{m.org_create_title}</span>
          </button>
        </ChooseDialog>
      )}
      {open === "create" && (
        <Suspense fallback={null}>
          <CreateOrgDialog onClose={() => setOpen(undefined)} />
        </Suspense>
      )}
    </>
  );
}
