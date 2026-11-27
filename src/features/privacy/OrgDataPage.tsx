import { useSuspenseQuery } from "@tanstack/react-query";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Page } from "#src/core/ui/Page.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { useOrg } from "../orgs/permissions.ts";
import { ExportList } from "./ExportList.tsx";
import { orgExportsQuery, useRequestOrgExport } from "./queries.ts";

export function OrgDataPage() {
  const { org } = useOrg();
  const { data: exports } = useSuspenseQuery(orgExportsQuery(org.id));
  const request = useRequestOrgExport(org.id);

  return (
    <Page title={m.privacy_org_export_title} parent="/settings">
      <p className="page-lead">{m.privacy_org_export_description}</p>
      <ExportList exports={exports} orgId={org.id} />
      <ProblemAlert error={request.error} />
      <div>
        <Button variant="primary" pending={request.isPending} onClick={() => request.mutate()}>
          {m.privacy_export_request}
        </Button>
      </div>
    </Page>
  );
}
