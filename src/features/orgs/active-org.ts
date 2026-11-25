import type { components } from "#src/core/api/schema.d.ts";

type OrgSummary = components["schemas"]["OrgSummary"];

const KEY = "org";

export function rememberOrg(orgId: string): void {
  try {
    localStorage.setItem(KEY, orgId);
  } catch {}
}

export function forgetOrg(orgId: string): void {
  try {
    if (localStorage.getItem(KEY) === orgId) {
      localStorage.removeItem(KEY);
    }
  } catch {}
}

export function defaultOrg(orgs: readonly OrgSummary[]): OrgSummary | undefined {
  let remembered: string | null = null;
  try {
    remembered = localStorage.getItem(KEY);
  } catch {}
  return orgs.find((org) => org.id === remembered) ?? orgs.find((org) => org.personal) ?? orgs[0];
}
