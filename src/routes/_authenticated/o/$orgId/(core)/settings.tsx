import { createFileRoute } from "@tanstack/react-router";
import { OrgSettingsLayout } from "#src/features/orgs/OrgSettingsLayout.tsx";

export const Route = createFileRoute("/_authenticated/o/$orgId/(core)/settings")({
  component: OrgSettingsLayout,
});
