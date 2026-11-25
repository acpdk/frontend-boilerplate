export interface SessionStarted {
  mfaRequired: boolean;
}

export function sessionStarted(value: unknown): SessionStarted {
  if (
    typeof value === "object" &&
    value !== null &&
    "mfa_required" in value &&
    typeof value.mfa_required === "boolean"
  ) {
    return { mfaRequired: value.mfa_required };
  }
  throw new Error("Unexpected response");
}
