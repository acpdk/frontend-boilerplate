import { urlToken } from "#src/core/session/url-secrets.ts";

const KEY = "invitation";
const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function pendingInvitation(): string | undefined {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (
      typeof stored === "object" &&
      stored !== null &&
      "token" in stored &&
      typeof stored.token === "string" &&
      "expires" in stored &&
      typeof stored.expires === "number" &&
      stored.expires > Date.now()
    ) {
      return stored.token;
    }
    localStorage.removeItem(KEY);
  } catch {}
  return undefined;
}

export function keepInvitationFromUrl(): string | undefined {
  const token = urlToken();
  if (token) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ token, expires: Date.now() + INVITATION_TTL_MS }));
    } catch {}
  }
  return token ?? pendingInvitation();
}

export function forgetInvitation(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
