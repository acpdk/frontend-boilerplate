import { createFileRoute } from "@tanstack/react-router";
import { GeneralPage } from "#src/features/orgs/GeneralPage.tsx";

export const Route = createFileRoute("/_authenticated/o/$orgId/(core)/settings/general")({
  component: GeneralPage,
});
