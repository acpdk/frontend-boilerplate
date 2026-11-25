import { urlToken } from "#src/core/session/url-secrets.ts";

const KEY = "invitation";

export function pendingInvitation(): string | undefined {
  try {
    return sessionStorage.getItem(KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

export function keepInvitationFromUrl(): string | undefined {
  const token = urlToken();
  if (token) {
    try {
      sessionStorage.setItem(KEY, token);
    } catch {}
  }
  return token ?? pendingInvitation();
}

export function forgetInvitation(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
}
