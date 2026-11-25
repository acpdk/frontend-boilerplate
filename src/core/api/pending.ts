export function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null && key in value ? Reflect.get(value, key) : undefined;
}

function text(value: unknown, key: string): string {
  const result = field(value, key);
  if (typeof result !== "string") {
    throw unexpected(key);
  }
  return result;
}

function flag(value: unknown, key: string): boolean {
  const result = field(value, key);
  if (typeof result !== "boolean") {
    throw unexpected(key);
  }
  return result;
}

function texts(value: unknown, key: string): string[] {
  const result = field(value, key);
  if (!Array.isArray(result) || !result.every((item) => typeof item === "string")) {
    throw unexpected(key);
  }
  return result;
}

function unexpected(key: string): Error {
  return new Error(`Unexpected response: ${key}`);
}

export interface SessionStarted {
  mfaRequired: boolean;
}

export const sessionStarted = (value: unknown): SessionStarted => ({ mfaRequired: flag(value, "mfa_required") });

export const passwordRequired = (value: unknown): boolean => flag(value, "password_required");

export interface TotpSetup {
  uri: string;
  secret: string;
}

export const totpSetup = (value: unknown): TotpSetup => ({
  uri: text(value, "otpauth_url"),
  secret: text(value, "secret"),
});

export const recoveryCodes = (value: unknown): string[] => texts(value, "recovery_codes");

export interface Ceremony {
  id: string;
  options: unknown;
}

export const ceremony = (value: unknown): Ceremony => ({
  id: text(value, "ceremony_id"),
  options: field(value, "options"),
});

export const redirectUrl = (value: unknown): string => text(value, "url");

export const providers = (value: unknown): string[] => texts(value, "providers");

export const linkedProviders = (value: unknown): string[] => texts(value, "linked");

export const createdId = (value: unknown): string => text(value, "id");

export interface CreatedApiKey {
  id: string;
  key: string;
}

export const createdApiKey = (value: unknown): CreatedApiKey => ({ id: text(value, "id"), key: text(value, "key") });

export const acceptedOrgId = (value: unknown): string => text(value, "org_id");
