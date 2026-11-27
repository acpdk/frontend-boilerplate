import type { components } from "#src/core/api/schema.d.ts";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Row } from "#src/core/ui/Group.tsx";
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
      <ul aria-label={m.privacy_exports_list} className="list">
        {exports.map((item) => (
          <Row
            key={item.id}
            title={m.privacy_export_requested(formatDateTime(item.created_at))}
            sub={
              item.status === "ready" && item.expires_at
                ? m.privacy_export_ready(formatDateTime(item.expires_at))
                : item.status === "pending"
                  ? m.privacy_export_pending
                  : m.privacy_export_unavailable
            }
          >
            {item.status === "ready" && (
              <Button
                size="sm"
                pending={download.isPending && download.variables.id === item.id}
                onClick={() => download.mutate(orgId ? { id: item.id, orgId } : { id: item.id })}
              >
                {m.common_download}
              </Button>
            )}
          </Row>
        ))}
      </ul>
      <ProblemAlert error={download.error} />
    </>
  );
}
