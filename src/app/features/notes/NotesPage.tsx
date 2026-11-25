import { useSuspenseQuery } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { Form } from "react-aria-components";
import { formatDateTime } from "#src/core/i18n/format.ts";
import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { field } from "#src/core/ui/form.ts";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { TextField } from "#src/core/ui/TextField.tsx";
import { useOrg } from "#src/features/orgs/permissions.ts";
import { NOTES_WRITE, notesQuery, useCreateNote, useDeleteNote } from "./queries.ts";

export function NotesPage() {
  const { org, can } = useOrg();
  const { data: notes } = useSuspenseQuery(notesQuery(org.id));
  const create = useCreateNote(org.id);
  const remove = useDeleteNote(org.id);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    create.mutate(field(new FormData(form), "body"), { onSuccess: () => form.reset() });
  }

  return (
    <main className="flex max-w-2xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">{m.product_notes_title}</h1>
      {can(NOTES_WRITE) && (
        <Form onSubmit={submit} className="flex flex-col gap-4">
          <TextField label={m.product_notes_new} name="body" maxLength={10_000} isRequired multiline />
          <ProblemAlert error={create.error} />
          <div>
            <Button type="submit" isPending={create.isPending}>
              {m.product_notes_add}
            </Button>
          </div>
        </Form>
      )}
      {notes.length === 0 && <p className="text-muted">{m.product_notes_empty}</p>}
      <ul aria-label={m.product_notes_title} className="flex flex-col divide-y divide-line">
        {notes.map((note) => (
          <li key={note.id} className="flex items-start justify-between gap-4 py-3">
            <div className="flex min-w-0 flex-col gap-1">
              <p className="whitespace-pre-wrap break-words">{note.body}</p>
              <span className="text-sm text-muted">{formatDateTime(note.created_at)}</span>
            </div>
            {can(NOTES_WRITE) && (
              <Button variant="secondary" onPress={() => remove.mutate(note.id)}>
                {m.common_remove}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <ProblemAlert error={remove.error} />
    </main>
  );
}
