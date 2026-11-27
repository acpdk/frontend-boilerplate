import { type ErrorComponentProps, Link, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { Problem } from "../api/problem.ts";
import { m } from "../i18n/messages.ts";
import { signInPath } from "../session/next.ts";
import { Button } from "./Button.tsx";
import { Gate } from "./Gate.tsx";
import { problemText } from "./ProblemAlert.tsx";

const explained = new Set(["forbidden", "mfa-required", "device-bound-required", "rate-limited", "unavailable"]);
const securityFixes = new Set(["mfa-required", "device-bound-required"]);

export function ErrorPage({ error }: ErrorComponentProps) {
  const router = useRouter();
  const problem = error instanceof Problem ? error : undefined;
  const signedOut = problem?.code === "unauthenticated";

  useEffect(() => {
    if (signedOut) {
      globalThis.location.assign(signInPath(globalThis.location));
    }
  }, [signedOut]);

  if (signedOut) {
    return null;
  }
  return (
    <Gate
      title={problem && explained.has(problem.code) ? problemText(problem) : m.common_error_title}
      lead={problem?.requestId && m.common_error_reference(problem.requestId)}
      footer={<Link to="/">{m.common_back_home}</Link>}
    >
      {problem && securityFixes.has(problem.code) ? (
        <Link to="/settings/security" className="btn btn-primary btn-lg btn-block">
          {m.settings_security}
        </Link>
      ) : (
        <Button variant="primary" size="lg" block onClick={() => router.invalidate()}>
          {m.common_error_retry}
        </Button>
      )}
    </Gate>
  );
}
