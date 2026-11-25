import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/(core)/settings/")({
  beforeLoad: () => {
    throw redirect({ to: "/settings/profile" });
  },
});
