import { createFileRoute } from "@tanstack/react-router";
import { PrivacyPage } from "#src/features/privacy/PrivacyPage.tsx";
import { consentsQuery, erasureQuery, exportsQuery } from "#src/features/privacy/queries.ts";

export const Route = createFileRoute("/_authenticated/(core)/settings/privacy")({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(consentsQuery),
      queryClient.ensureQueryData(exportsQuery),
      queryClient.ensureQueryData(erasureQuery),
    ]),
  component: PrivacyPage,
});
