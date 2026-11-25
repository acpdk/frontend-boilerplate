import { type FormEvent, useState } from "react";
import { Form } from "react-aria-components";
import { m } from "#src/core/i18n/messages.ts";
import { passkeysSupported } from "#src/core/passkeys/webauthn.ts";
import { useSignOut } from "#src/core/session/sign-out.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { field } from "#src/core/ui/form.ts";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";
import { AuthLayout } from "./AuthLayout.tsx";
import { useCompleteSignIn, usePasskeySignIn, useSecondFactor } from "./queries.ts";

export function MfaPage({ next }: { next: string }) {
  const [kind, setKind] = useState<"totp" | "recovery">("totp");
  const secondFactor = useSecondFactor();
  const passkey = usePasskeySignIn();
  const complete = useCompleteSignIn();
  const signOut = useSignOut();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = field(new FormData(event.currentTarget), "code");
    secondFactor.mutate({ kind, code }, { onSuccess: (result) => complete(result, next) });
  }

  return (
    <AuthLayout
      title={m.mfa_title}
      footer={
        <Button variant="secondary" onPress={() => signOut.mutate()}>
          {m.auth_sign_out}
        </Button>
      }
    >
      <Form key={kind} onSubmit={submit} className="flex flex-col gap-4">
        <TextField
          label={kind === "totp" ? m.mfa_code : m.mfa_recovery_code}
          name="code"
          inputMode={kind === "totp" ? "numeric" : "text"}
          autoComplete="one-time-code"
          isRequired
          autoFocus
        />
        <ProblemAlert error={secondFactor.error} messages={{ unauthenticated: m.mfa_failed }} />
        <Button type="submit" isPending={secondFactor.isPending}>
          {m.mfa_submit}
        </Button>
        <Button variant="secondary" onPress={() => setKind(kind === "totp" ? "recovery" : "totp")}>
          {kind === "totp" ? m.mfa_use_recovery : m.mfa_use_code}
        </Button>
      </Form>
      {passkeysSupported() && (
        <Button
          variant="secondary"
          onPress={() => passkey.mutate(undefined, { onSuccess: (result) => complete(result, next) })}
        >
          {m.auth_use_passkey}
        </Button>
      )}
      <ProblemAlert error={passkey.error} messages={{ unauthenticated: m.auth_passkey_failed }} />
    </AuthLayout>
  );
}
