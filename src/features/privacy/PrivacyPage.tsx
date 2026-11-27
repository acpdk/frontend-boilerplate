import { useSuspenseQuery } from "@tanstack/react-query";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { type MessageKey, m } from "#src/core/i18n/messages.ts";
import { Notice } from "#src/core/ui/Banner.tsx";
import { Button } from "#src/core/ui/Button.tsx";
import { ConfirmButton } from "#src/core/ui/ConfirmButton.tsx";
import { Group } from "#src/core/ui/Group.tsx";
import { Page } from "#src/core/ui/Page.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { SwitchRow } from "#src/core/ui/Switch.tsx";
import { ExportList } from "./ExportList.tsx";
import {
  consentsQuery,
  erasureQuery,
  exportsQuery,
  useCancelErasure,
  useRequestExport,
  useScheduleErasure,
  useUpdateConsent,
} from "./queries.ts";

const purposes: Partial<Record<string, MessageKey>> = {
  marketing_email: "privacy_purpose_marketing_email",
  product_analytics: "privacy_purpose_product_analytics",
  personalized_ads: "privacy_purpose_personalized_ads",
};

export function PrivacyPage() {
  return (
    <Page title={m.settings_privacy} parent="/settings">
      <ConsentsSection />
      <ExportSection />
      <ErasureSection />
    </Page>
  );
}

function ConsentsSection() {
  const { data: consents } = useSuspenseQuery(consentsQuery);
  const update = useUpdateConsent();
  const gpc = navigator.globalPrivacyControl === true;

  return (
    <Group title={m.privacy_consents_title} description={m.privacy_consents_description}>
      {gpc && <Notice>{m.privacy_gpc_on}</Notice>}
      <div className="group-body">
        {consents.map((consent) => {
          const label = purposes[consent.purpose];
          return (
            <SwitchRow
              key={`${consent.purpose}-${consent.granted}-${consent.updated_at}`}
              label={label ? m[label] : consent.purpose}
              hint={consent.source === "gpc" && m.privacy_withdrawn_by_gpc}
              defaultChecked={consent.granted}
              onChange={(event) => update.mutate({ purpose: consent.purpose, granted: event.target.checked })}
            />
          );
        })}
      </div>
      <ProblemAlert error={update.error} />
    </Group>
  );
}

function ExportSection() {
  const { data: exports } = useSuspenseQuery(exportsQuery);
  const request = useRequestExport();

  return (
    <Group title={m.privacy_export_title} description={m.privacy_export_description}>
      <ExportList exports={exports} />
      <ProblemAlert error={request.error} />
      <div>
        <Button pending={request.isPending} onClick={() => request.mutate()}>
          {m.privacy_export_request}
        </Button>
      </div>
    </Group>
  );
}

function ErasureSection() {
  const { data: request } = useSuspenseQuery(erasureQuery);
  const schedule = useScheduleErasure();
  const cancel = useCancelErasure();

  return (
    <Group title={m.privacy_erasure_title} description={m.privacy_erasure_description}>
      {request?.status === "in_progress" && <Notice>{m.privacy_erasure_in_progress}</Notice>}
      {request?.status === "scheduled" && (
        <>
          {request.dueAt && <Notice tone="warn">{m.privacy_erasure_scheduled(formatDateTime(request.dueAt))}</Notice>}
          <ProblemAlert error={cancel.error} />
          <div>
            <Button variant="primary" pending={cancel.isPending} onClick={() => cancel.mutate()}>
              {m.privacy_erasure_cancel}
            </Button>
          </div>
        </>
      )}
      {!request && (
        <div>
          <ConfirmButton
            label={m.privacy_erasure_schedule}
            title={m.privacy_erasure_title_confirm}
            confirmLabel={m.privacy_erasure_schedule}
            onConfirm={() => schedule.mutateAsync()}
          >
            {m.privacy_erasure_confirm}
          </ConfirmButton>
        </div>
      )}
    </Group>
  );
}
