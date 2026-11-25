import createClient from "openapi-fetch";
import { recover } from "../session/recovery.ts";
import { Problem } from "./problem.ts";
import type { paths } from "./schema.d.ts";

export const api = createClient<paths>({ baseUrl: globalThis.location.origin });

const replays = new WeakMap<Request, Request>();

api.use({
  onRequest({ request }) {
    replays.set(request, request.clone());
    return undefined;
  },
  async onResponse({ request, response }) {
    if (response.ok) {
      return undefined;
    }
    const problem = await Problem.from(response);
    const replay = replays.get(request);
    const retry = replay && (await recover(problem));
    if (!replay || !retry) {
      throw problem;
    }
    const headers = new Headers(replay.headers);
    for (const [name, value] of Object.entries(retry.headers)) {
      headers.set(name, value);
    }
    const repeated = await fetch(new Request(replay, { headers }));
    if (!repeated.ok) {
      throw await Problem.from(repeated);
    }
    return repeated;
  },
});

export function body<T>(result: { data?: T | undefined }): T {
  if (result.data === undefined) {
    throw new Error("Empty response");
  }
  return result.data;
}
