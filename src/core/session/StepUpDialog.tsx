import { useMutation, useQuery } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { Form } from "react-aria-components";
import { api, body } from "../api/client.ts";
import { m } from "../i18n/messages.ts";
import { signInWithPasskey } from "../passkeys/sign-in.ts";
import { passkeysSupported } from "../passkeys/webauthn.ts";
import { Button } from "../ui/Button.tsx";
import { Dialog } from "../ui/Dialog.tsx";
import { field } from "../ui/form.ts";
import { ProblemAlert } from "../ui/ProblemAlert.tsx";
import { TextField } from "../ui/TextField.tsx";
import { meQuery } from "./queries.ts";
import type { Retry } from "./recovery.ts";

export function StepUpDialog({ finish }: { finish: (retry: Retry | undefined) => void }) {
  const { data: me } = useQuery(meQuery);
  const confirm = useMutation({
    mutationFn: async (credential: { password: string } | { code: string } | "passkey") => {
      if (credential === "passkey") {
        await signInWithPasskey();
        const current = body(await api.GET("/api/v1/me"));
        if (current.id !== me?.id) {
          globalThis.location.assign("/");
        }
      } else if ("password" in credential) {
        await api.POST("/api/v1/auth/reauthenticate", { body: credential });
      } else {
        await api.POST("/api/v1/auth/mfa/totp", { body: credential });
      }
    },
    onSuccess: () => finish({ headers: {} }),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const code = field(form, "code");
    confirm.mutate(code ? { code } : { password: field(form, "password") });
  }

  return (
    <Dialog title={m.step_up_title} isOpen onOpenChange={() => finish(undefined)}>
      <p className="text-sm text-muted">{m.step_up_description}</p>
      <Form onSubmit={submit} className="flex flex-col gap-4">
        {me?.mfa_enabled ? (
          <TextField
            label={m.mfa_code}
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            isRequired
            autoFocus
          />
        ) : (
          <TextField
            label={m.auth_password}
            name="password"
            type="password"
            autoComplete="current-password"
            isRequired
            autoFocus
          />
        )}
        <ProblemAlert error={confirm.error} messages={{ unauthenticated: m.step_up_failed }} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" isPending={confirm.isPending}>
            {m.step_up_confirm}
          </Button>
          {passkeysSupported() && (
            <Button variant="secondary" onPress={() => confirm.mutate("passkey")}>
              {m.auth_use_passkey}
            </Button>
          )}
          <Button variant="secondary" onPress={() => finish(undefined)}>
            {m.common_cancel}
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}
