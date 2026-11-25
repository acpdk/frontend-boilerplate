import { useSuspenseQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { Form } from "react-aria-components";
import { queryClient } from "#src/core/api/query-client.ts";
import { m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Dialog } from "#src/core/ui/Dialog.tsx";
import { field } from "#src/core/ui/form.ts";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { QrCode } from "#src/core/ui/QrCode.tsx";
import { Section } from "#src/core/ui/Section.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";
import { useConfirmTotp, useDisableTotp, useStartTotp } from "./queries.ts";
import { RecoveryCodes } from "./RecoveryCodes.tsx";

export function TwoFactorSection() {
  const { data: me } = useSuspenseQuery(meQuery);
  const start = useStartTotp();
  const confirm = useConfirmTotp();
  const disable = useDisableTotp();
  const [open, setOpen] = useState(false);

  function close() {
    setOpen(false);
    start.reset();
    confirm.reset();
    void queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    confirm.mutate(field(new FormData(event.currentTarget), "code"));
  }

  return (
    <Section title={m.security_two_factor_title} description={m.security_two_factor_description}>
      <p className="text-sm">{me.mfa_enabled ? m.security_two_factor_on : m.security_two_factor_off}</p>
      <ProblemAlert error={start.error ?? disable.error} />
      <div>
        {me.mfa_enabled ? (
          <Button variant="secondary" isPending={disable.isPending} onPress={() => disable.mutate()}>
            {m.security_two_factor_disable}
          </Button>
        ) : (
          <Button
            isPending={start.isPending}
            onPress={() => start.mutate(undefined, { onSuccess: () => setOpen(true) })}
          >
            {m.security_two_factor_enable}
          </Button>
        )}
      </div>
      <Dialog title={m.security_two_factor_title} isOpen={open} onOpenChange={close} isDismissable={!confirm.data}>
        {confirm.data ? (
          <>
            <RecoveryCodes codes={confirm.data} />
            <Button onPress={close}>{m.common_done}</Button>
          </>
        ) : (
          start.data && (
            <Form onSubmit={submit} className="flex flex-col gap-4">
              <p className="text-sm text-muted">{m.security_two_factor_scan}</p>
              <QrCode value={start.data.uri} label={m.security_two_factor_qr} />
              <p className="text-sm">
                {m.security_two_factor_secret} <code className="break-all font-mono">{start.data.secret}</code>
              </p>
              <TextField label={m.mfa_code} name="code" inputMode="numeric" autoComplete="one-time-code" isRequired />
              <ProblemAlert error={confirm.error} messages={{ unauthenticated: m.mfa_failed }} />
              <Button type="submit" isPending={confirm.isPending}>
                {m.security_two_factor_confirm}
              </Button>
            </Form>
          )
        )}
      </Dialog>
    </Section>
  );
}
