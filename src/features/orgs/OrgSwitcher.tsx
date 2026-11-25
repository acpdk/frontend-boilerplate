import { useSuspenseQuery } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, MenuItem, MenuTrigger, Popover, Separator } from "react-aria-components";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { CreateOrgDialog } from "./CreateOrgDialog.tsx";
import { orgsQuery } from "./queries.ts";

const CREATE = "create";

export function OrgSwitcher({ currentId }: { currentId: string | undefined }) {
  const router = useRouter();
  const { data: orgs } = useSuspenseQuery(orgsQuery);
  const [creating, setCreating] = useState(false);
  const current = orgs.find((org) => org.id === currentId);

  function select(key: string) {
    if (key === CREATE) {
      setCreating(true);
    } else {
      void router.navigate({ to: "/o/$orgId", params: { orgId: key } });
    }
  }

  return (
    <>
      <MenuTrigger>
        <Button variant="secondary">{current ? m.org_current(current.name) : m.org_switch}</Button>
        <Popover className="min-w-56 rounded-md border border-line bg-surface p-1 shadow-lg">
          <Menu onAction={(key) => select(String(key))} className="outline-none">
            {orgs.map((org) => (
              <MenuItem
                key={org.id}
                id={org.id}
                className="cursor-default rounded px-3 py-2 text-sm outline-none data-focused:bg-line/50"
              >
                {org.name}
              </MenuItem>
            ))}
            <Separator className="my-1 border-t border-line" />
            <MenuItem
              id={CREATE}
              className="cursor-default rounded px-3 py-2 text-sm outline-none data-focused:bg-line/50"
            >
              {m.org_create_title}
            </MenuItem>
          </Menu>
        </Popover>
      </MenuTrigger>
      <CreateOrgDialog isOpen={creating} onOpenChange={setCreating} />
    </>
  );
}
