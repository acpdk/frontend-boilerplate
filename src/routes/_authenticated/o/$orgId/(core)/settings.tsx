import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/o/$orgId/(core)/settings")({
  staticData: { page: true },
});
