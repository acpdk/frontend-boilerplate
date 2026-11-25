import type { components } from "./schema.d.ts";

type ProblemBody = components["schemas"]["Problem"];

export class Problem extends Error {
  readonly type: string;
  readonly status: number;
  readonly detail: string | undefined;
  readonly requestId: string | undefined;
  readonly retryAfterSeconds: number | undefined;

  constructor(body: ProblemBody, headers = new Headers()) {
    super(body.detail ?? body.title);
    this.name = "Problem";
    this.type = body.type;
    this.status = body.status;
    this.detail = body.detail ?? undefined;
    this.requestId = headers.get("x-request-id") ?? undefined;
    const retryAfter = Number(headers.get("retry-after"));
    this.retryAfterSeconds = retryAfter > 0 ? retryAfter : undefined;
  }

  get code(): string {
    return this.type.replace(/^\/problems\//, "");
  }

  static async from(response: Response): Promise<Problem> {
    const body: unknown = await response.json().catch(() => null);
    const fallback = { type: "/problems/internal", title: "Request failed", status: response.status };
    return new Problem(isProblemBody(body) ? body : fallback, response.headers);
  }
}

export function isProblem(error: unknown, code: string): error is Problem {
  return error instanceof Problem && error.code === code;
}

function isProblemBody(value: unknown): value is ProblemBody {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    typeof value.type === "string" &&
    "title" in value &&
    typeof value.title === "string" &&
    "status" in value &&
    typeof value.status === "number"
  );
}

export const forbidden = (): Problem => new Problem({ type: "/problems/forbidden", title: "Forbidden", status: 403 });
