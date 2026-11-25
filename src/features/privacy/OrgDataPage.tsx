import { useSuspenseQuery } from "@tanstack/react-query";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { Section } from "#src/core/ui/Section.tsx";
import { useOrg } from "../orgs/permissions.ts";
import { ExportList } from "./ExportList.tsx";
import { orgExportsQuery, useRequestOrgExport } from "./queries.ts";

export function OrgDataPage() {
  const { org } = useOrg();
  const { data: exports } = useSuspenseQuery(orgExportsQuery(org.id));
  const request = useRequestOrgExport(org.id);

  return (
    <Section title={m.privacy_org_export_title} description={m.privacy_org_export_description}>
      <ExportList exports={exports} orgId={org.id} />
      <ProblemAlert error={request.error} />
      <div>
        <Button isPending={request.isPending} onPress={() => request.mutate()}>
          {m.privacy_export_request}
        </Button>
      </div>
    </Section>
  );
}
