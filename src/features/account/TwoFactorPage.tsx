import { type FormEvent, useEffect, useRef } from "react";
import { queryClient } from "#src/core/api/query-client.ts";
import { m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { TextField } from "#src/core/ui/Field.tsx";
import { field } from "#src/core/ui/form.ts";
import { Page, useBack } from "#src/core/ui/Page.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { QrCode } from "#src/core/ui/QrCode.tsx";
import { useConfirmTotp, useStartTotp } from "./queries.ts";
import { RecoveryCodes } from "./RecoveryCodes.tsx";

export function TwoFactorPage() {
  const back = useBack("/settings/security");
  const start = useStartTotp();
  const confirm = useConfirmTotp();
  const started = useRef(false);

  useEffect(() => {
    if (!started.current) {
      started.current = true;
      start.mutate();
    }
  }, [start]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    confirm.mutate(field(new FormData(event.currentTarget), "code"), {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: meQuery.queryKey }),
    });
  }

  return (
    <Page title={m.security_two_factor_title} parent="/settings/security">
      <ProblemAlert error={start.error} />
      {confirm.data ? (
        <>
          <RecoveryCodes codes={confirm.data} />
          <div>
            <Button variant="primary" onClick={back}>
              {m.common_done}
            </Button>
          </div>
        </>
      ) : (
        start.data && (
          <form className="stack" onSubmit={submit}>
            <p className="page-lead">{m.security_two_factor_scan}</p>
            <QrCode value={start.data.uri} label={m.security_two_factor_qr} />
            <div className="field">
              <span className="label">{m.security_two_factor_secret}</span>
              <code className="code-text">{start.data.secret}</code>
            </div>
            <TextField label={m.mfa_code} name="code" inputMode="numeric" autoComplete="one-time-code" required />
            <ProblemAlert error={confirm.error} messages={{ unauthenticated: m.mfa_failed }} />
            <div>
              <Button variant="primary" type="submit" pending={confirm.isPending}>
                {m.security_two_factor_confirm}
              </Button>
            </div>
          </form>
        )
      )}
    </Page>
  );
}
