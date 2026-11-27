import { useState } from "react";
import { m } from "../i18n/messages.ts";
import { Button } from "./Button.tsx";
import { Dialog } from "./Dialog.tsx";
import { ProblemAlert } from "./ProblemAlert.tsx";

interface ConfirmButtonProps {
  label: string;
  title: string;
  children: string;
  confirmLabel: string;
  onConfirm: () => Promise<unknown>;
  row?: boolean;
}

export function ConfirmButton({ label, title, children, confirmLabel, onConfirm, row }: ConfirmButtonProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  async function confirm() {
    setPending(true);
    setError(null);
    try {
      await onConfirm();
      setOpen(false);
    } catch (failure) {
      setError(failure instanceof Error ? failure : new Error(String(failure)));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={row ? "setting action danger" : "btn btn-danger btn-sm"}
        onClick={() => setOpen(true)}
      >
        {label}
      </button>
      {open && (
        <Dialog
          title={title}
          description={children}
          onClose={() => setOpen(false)}
          actions={
            <>
              <Button onClick={() => setOpen(false)}>{m.common_cancel}</Button>
              <Button variant="danger-fill" pending={pending} onClick={confirm}>
                {confirmLabel}
              </Button>
            </>
          }
        >
          <ProblemAlert error={error} />
        </Dialog>
      )}
    </>
  );
}
