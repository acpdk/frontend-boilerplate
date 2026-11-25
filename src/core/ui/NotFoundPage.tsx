import { Link } from "@tanstack/react-router";
import { m } from "../i18n/messages.ts";

export function NotFoundPage() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-8">
      <h1 className="text-2xl font-semibold">{m.common_not_found_title}</h1>
      <Link to="/" className="underline">
        {m.common_back_home}
      </Link>
    </main>
  );
}
