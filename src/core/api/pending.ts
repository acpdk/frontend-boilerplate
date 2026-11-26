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

export function emailConfirmed(value: unknown): "signed-in" | "sign-in-required" {
  if (field(value, "login_required") === true) {
    return "sign-in-required";
  }
  sessionStarted(value);
  return "signed-in";
}

export const oidcFinished = (value: unknown): "linked" | SessionStarted =>
  field(value, "linked") === true ? "linked" : sessionStarted(value);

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

export interface Plan {
  name: string;
  prices: string[];
  features: string[];
  limits: Record<string, number>;
}

export interface Catalog {
  free: Plan;
  plans: Record<string, Plan>;
}

function plan(value: unknown): Plan {
  const limits = field(value, "limits");
  return {
    name: text(value, "name"),
    prices: texts(value, "prices"),
    features: texts(value, "features"),
    limits: Object.fromEntries(
      Object.entries(typeof limits === "object" && limits !== null ? limits : {}).filter(
        (entry): entry is [string, number] => typeof entry[1] === "number",
      ),
    ),
  };
}

export const catalog = (value: unknown): Catalog => {
  const plans = field(value, "plans");
  return {
    free: plan(field(value, "free")),
    plans: Object.fromEntries(
      Object.entries(typeof plans === "object" && plans !== null ? plans : {}).map(([key, item]) => [key, plan(item)]),
    ),
  };
};

export interface Checkout {
  customData: Record<string, unknown>;
  customerId: string | undefined;
}

export const checkout = (value: unknown): Checkout => {
  const customData = field(value, "custom_data");
  const customerId = field(value, "customer_id");
  if (typeof customData !== "object" || customData === null) {
    throw unexpected("custom_data");
  }
  return { customData: { ...customData }, customerId: typeof customerId === "string" ? customerId : undefined };
};

export interface Erasure {
  status: "scheduled" | "in_progress";
  dueAt: string | undefined;
}

export function erasure(value: unknown): Erasure {
  const dueAt = field(value, "due_at");
  return {
    status: text(value, "status") === "in_progress" ? "in_progress" : "scheduled",
    dueAt: typeof dueAt === "string" ? dueAt : undefined,
  };
}
