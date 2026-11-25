import createClient from "openapi-fetch";
import { Problem } from "./problem.ts";
import type { paths } from "./schema.d.ts";

export const api = createClient<paths>({ baseUrl: globalThis.location.origin });

api.use({
  async onResponse({ response }) {
    if (!response.ok) {
      throw await Problem.from(response);
    }
    return undefined;
  },
});

export function body<T>(result: { data?: T }): T {
  if (result.data === undefined) {
    throw new Error("Empty response");
  }
  return result.data;
}
