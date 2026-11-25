import { type ErrorComponentProps, Link } from "@tanstack/react-router";
import { isProblem, Problem } from "../api/problem.ts";
import { m } from "../i18n/messages.ts";
import { Button } from "./Button.tsx";

export function ErrorPage({ error, reset }: ErrorComponentProps) {
  const requestId = error instanceof Problem ? error.requestId : undefined;
  const forbidden = isProblem(error, "forbidden");
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-8">
      <h1 className="text-2xl font-semibold">{forbidden ? m.problem_forbidden : m.common_error_title}</h1>
      {requestId && <p className="text-sm text-muted">{m.common_error_reference(requestId)}</p>}
      <div className="flex gap-2">
        <Button onPress={reset}>{m.common_error_retry}</Button>
        <Link to="/" className="inline-flex h-10 items-center px-4 underline">
          {m.common_back_home}
        </Link>
      </div>
    </main>
  );
}
