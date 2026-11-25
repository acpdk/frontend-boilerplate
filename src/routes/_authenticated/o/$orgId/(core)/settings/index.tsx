import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/o/$orgId/(core)/settings/")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/o/$orgId/settings/general", params });
  },
});
