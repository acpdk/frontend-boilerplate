import { type ErrorComponentProps, Link, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { Problem } from "../api/problem.ts";
import { m } from "../i18n/messages.ts";
import { signInPath } from "../session/next.ts";
import { Button } from "./Button.tsx";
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
    <main className="mx-auto flex max-w-md flex-col gap-4 p-8">
      <h1 className="text-2xl font-semibold">
        {problem && explained.has(problem.code) ? problemText(problem) : m.common_error_title}
      </h1>
      {problem?.requestId && <p className="text-sm text-muted">{m.common_error_reference(problem.requestId)}</p>}
      <div className="flex flex-wrap gap-2">
        {problem && securityFixes.has(problem.code) ? (
          <Link to="/settings/security" className="inline-flex h-10 items-center px-4 underline">
            {m.settings_security}
          </Link>
        ) : (
          <Button onPress={() => router.invalidate()}>{m.common_error_retry}</Button>
        )}
        <Link to="/" className="inline-flex h-10 items-center px-4 underline">
          {m.common_back_home}
        </Link>
      </div>
    </main>
  );
}
