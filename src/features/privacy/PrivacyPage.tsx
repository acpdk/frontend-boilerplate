import { useSuspenseQuery } from "@tanstack/react-query";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { type MessageKey, m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { ConfirmButton } from "#src/core/ui/ConfirmButton.tsx";
import { Notice } from "#src/core/ui/Notice.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { Section } from "#src/core/ui/Section.tsx";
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
    <div className="flex flex-col gap-6">
      <ConsentsSection />
      <ExportSection />
      <ErasureSection />
    </div>
  );
}

function ConsentsSection() {
  const { data: consents } = useSuspenseQuery(consentsQuery);
  const update = useUpdateConsent();
  const gpc = navigator.globalPrivacyControl === true;

  return (
    <Section title={m.privacy_consents_title} description={m.privacy_consents_description}>
      {gpc && <Notice>{m.privacy_gpc_on}</Notice>}
      <ul className="flex flex-col divide-y divide-line">
        {consents.map((consent) => {
          const label = purposes[consent.purpose];
          return (
            <li key={consent.purpose} className="flex items-center justify-between gap-4 py-2">
              <label className="flex items-center gap-3 text-sm">
                <input
                  key={`${consent.granted}-${consent.updated_at}`}
                  type="checkbox"
                  defaultChecked={consent.granted}
                  onChange={(event) => update.mutate({ purpose: consent.purpose, granted: event.target.checked })}
                  className="size-4 accent-accent"
                />
                {label ? m[label] : consent.purpose}
              </label>
              {consent.source === "gpc" && <span className="text-xs text-muted">{m.privacy_withdrawn_by_gpc}</span>}
            </li>
          );
        })}
      </ul>
      <ProblemAlert error={update.error} />
    </Section>
  );
}

function ExportSection() {
  const { data: exports } = useSuspenseQuery(exportsQuery);
  const request = useRequestExport();

  return (
    <Section title={m.privacy_export_title} description={m.privacy_export_description}>
      <ExportList exports={exports} />
      <ProblemAlert error={request.error} />
      <div>
        <Button isPending={request.isPending} onPress={() => request.mutate()}>
          {m.privacy_export_request}
        </Button>
      </div>
    </Section>
  );
}

function ErasureSection() {
  const { data: request } = useSuspenseQuery(erasureQuery);
  const schedule = useScheduleErasure();
  const cancel = useCancelErasure();

  return (
    <Section title={m.privacy_erasure_title} description={m.privacy_erasure_description}>
      {request?.status === "in_progress" && <Notice>{m.privacy_erasure_in_progress}</Notice>}
      {request?.status === "scheduled" && (
        <>
          {request.dueAt && <Notice>{m.privacy_erasure_scheduled(formatDateTime(request.dueAt))}</Notice>}
          <ProblemAlert error={cancel.error} />
          <div>
            <Button isPending={cancel.isPending} onPress={() => cancel.mutate()}>
              {m.privacy_erasure_cancel}
            </Button>
          </div>
        </>
      )}
      {!request && (
        <div>
          <ConfirmButton
            label={m.privacy_erasure_schedule}
            title={m.privacy_erasure_schedule}
            confirmLabel={m.privacy_erasure_schedule}
            onConfirm={() => schedule.mutateAsync()}
          >
            {m.privacy_erasure_confirm}
          </ConfirmButton>
        </div>
      )}
    </Section>
  );
}
