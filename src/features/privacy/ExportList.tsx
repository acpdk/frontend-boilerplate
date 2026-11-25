import type { components } from "#src/core/api/schema.d.ts";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { useDownloadExport } from "./queries.ts";

type ExportView = components["schemas"]["ExportView"];

export function ExportList({ exports, orgId }: { exports: ExportView[]; orgId?: string }) {
  const download = useDownloadExport();
  if (exports.length === 0) {
    return null;
  }
  return (
    <>
      <ul aria-label={m.privacy_exports_list} className="flex flex-col divide-y divide-line text-sm">
        {exports.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-4 py-2">
            <div className="flex flex-col">
              <span>{m.privacy_export_requested(formatDateTime(item.created_at))}</span>
              <span className="text-muted">
                {item.status === "ready" && item.expires_at
                  ? m.privacy_export_ready(formatDateTime(item.expires_at))
                  : item.status === "pending"
                    ? m.privacy_export_pending
                    : m.privacy_export_unavailable}
              </span>
            </div>
            {item.status === "ready" && (
              <Button
                variant="secondary"
                isPending={download.isPending && download.variables.id === item.id}
                onPress={() => download.mutate(orgId ? { id: item.id, orgId } : { id: item.id })}
              >
                {m.common_download}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <ProblemAlert error={download.error} />
    </>
  );
}
