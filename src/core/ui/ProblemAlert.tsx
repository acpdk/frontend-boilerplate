import { Problem } from "../api/problem.ts";
import { m } from "../i18n/messages.ts";
import { Alert } from "./Banner.tsx";

interface ProblemAlertProps {
  error: Error | null;
  messages?: Partial<Record<string, string>>;
}

export function ProblemAlert({ error, messages }: ProblemAlertProps) {
  return error && <Alert>{problemText(error, messages)}</Alert>;
}

export function problemText(error: Error, messages: Partial<Record<string, string>> = {}): string {
  if (error instanceof Problem) {
    return messages[error.code] ?? defaultText(error);
  }
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return m.passkey_cancelled;
  }
  if (error instanceof TypeError) {
    return m.problem_network;
  }
  return m.common_error_title;
}

function defaultText(problem: Problem): string {
  switch (problem.code) {
    case "rate-limited":
      return m.problem_rate_limited(Math.ceil((problem.retryAfterSeconds ?? 60) / 60));
    case "unavailable":
      return m.problem_unavailable;
    case "challenge-required":
      return m.problem_challenge;
    case "step-up-required":
      return m.problem_step_up;
    case "forbidden":
      return m.problem_forbidden;
    case "mfa-required":
      return m.problem_mfa_required;
    case "device-bound-required":
      return m.problem_device_bound;
    case "upgrade-required":
      return m.problem_upgrade;
    case "invalid-request":
    case "conflict":
      return problem.detail ?? problem.message;
    default:
      return problem.requestId
        ? `${m.common_error_title}. ${m.common_error_reference(problem.requestId)}`
        : m.common_error_title;
  }
}
