import { type FormEvent, useState } from "react";
import { m } from "#src/core/i18n/messages.ts";
import { passkeysSupported } from "#src/core/passkeys/webauthn.ts";
import { useSignOut } from "#src/core/session/sign-out.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { TextField } from "#src/core/ui/Field.tsx";
import { field } from "#src/core/ui/form.ts";
import { Gate } from "#src/core/ui/Gate.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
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
    <Gate
      title={m.mfa_title}
      footer={
        <Button size="lg" block onClick={() => signOut.mutate()}>
          {m.auth_sign_out}
        </Button>
      }
    >
      <form key={kind} className="stack" onSubmit={submit}>
        <TextField
          label={kind === "totp" ? m.mfa_code : m.mfa_recovery_code}
          name="code"
          inputMode={kind === "totp" ? "numeric" : "text"}
          autoComplete="one-time-code"
          required
          autoFocus
        />
        <ProblemAlert error={secondFactor.error} messages={{ unauthenticated: m.mfa_failed }} />
        <Button variant="primary" size="lg" block type="submit" pending={secondFactor.isPending}>
          {m.mfa_submit}
        </Button>
        <Button size="lg" block onClick={() => setKind(kind === "totp" ? "recovery" : "totp")}>
          {kind === "totp" ? m.mfa_use_recovery : m.mfa_use_code}
        </Button>
      </form>
      {passkeysSupported() && (
        <Button
          size="lg"
          block
          variant="secondary"
          onClick={() => passkey.mutate(undefined, { onSuccess: (result) => complete(result, next) })}
        >
          {m.auth_use_passkey}
        </Button>
      )}
      <ProblemAlert error={passkey.error} messages={{ unauthenticated: m.auth_passkey_failed }} />
    </Gate>
  );
}
