import { useMutation, useQuery } from "@tanstack/react-query";
import { type FormEvent, useId } from "react";
import { api, body } from "../api/client.ts";
import { m } from "../i18n/messages.ts";
import { signInWithPasskey } from "../passkeys/sign-in.ts";
import { passkeysSupported } from "../passkeys/webauthn.ts";
import { Button } from "../ui/Button.tsx";
import { Dialog } from "../ui/Dialog.tsx";
import { TextField } from "../ui/Field.tsx";
import { field } from "../ui/form.ts";
import { ProblemAlert } from "../ui/ProblemAlert.tsx";
import { linkedProvidersQuery, providerName, startOidc } from "./oidc.ts";
import { meQuery } from "./queries.ts";
import type { Retry } from "./recovery.ts";

export function StepUpDialog({ finish }: { finish: (retry: Retry | undefined) => void }) {
  const { data: me } = useQuery(meQuery);
  const { data: providers = [] } = useQuery(linkedProvidersQuery);
  const form = useId();
  const confirm = useMutation({
    mutationFn: async (credential: { password: string } | { code: string } | "passkey"): Promise<boolean> => {
      if (credential === "passkey") {
        await signInWithPasskey();
        return body(await api.GET("/api/v1/me")).id === me?.id;
      }
      if ("password" in credential) {
        await api.POST("/api/v1/auth/reauthenticate", { body: credential });
      } else {
        await api.POST("/api/v1/auth/mfa/totp", { body: credential });
      }
      return true;
    },
    onSuccess: (sameAccount) => {
      if (sameAccount) {
        finish({ headers: {} });
      } else {
        finish(undefined);
        globalThis.location.assign("/");
      }
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const code = field(form, "code");
    confirm.mutate(code ? { code } : { password: field(form, "password") });
  }

  return (
    <Dialog
      title={m.step_up_title}
      description={m.step_up_description}
      onClose={() => finish(undefined)}
      actions={
        <>
          <Button onClick={() => finish(undefined)}>{m.common_cancel}</Button>
          <Button variant="primary" type="submit" form={form} pending={confirm.isPending}>
            {m.step_up_confirm}
          </Button>
        </>
      }
    >
      <form id={form} className="stack" onSubmit={submit}>
        {me?.mfa_enabled ? (
          <TextField label={m.mfa_code} name="code" inputMode="numeric" autoComplete="one-time-code" required />
        ) : (
          <TextField label={m.auth_password} name="password" type="password" autoComplete="current-password" required />
        )}
        <ProblemAlert error={confirm.error} messages={{ unauthenticated: m.step_up_failed }} />
      </form>
      {passkeysSupported() && (
        <Button block onClick={() => confirm.mutate("passkey")}>
          {m.auth_use_passkey}
        </Button>
      )}
      {providers.map((provider) => (
        <Button
          key={provider}
          block
          onClick={() => {
            finish(undefined);
            void startOidc(provider, globalThis.location.pathname + globalThis.location.search);
          }}
        >
          {m.auth_continue_with(providerName(provider))}
        </Button>
      ))}
    </Dialog>
  );
}
