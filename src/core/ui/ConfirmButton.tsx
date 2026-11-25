import { type ReactNode, useState } from "react";
import { m } from "../i18n/messages.ts";
import { Button } from "./Button.tsx";
import { Dialog } from "./Dialog.tsx";
import { ProblemAlert } from "./ProblemAlert.tsx";

interface ConfirmButtonProps {
  label: string;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => Promise<unknown>;
}

export function ConfirmButton({ label, title, children, confirmLabel, onConfirm }: ConfirmButtonProps) {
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
      <Button variant="secondary" onPress={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog title={title} isOpen={open} onOpenChange={setOpen}>
        <div className="text-sm">{children}</div>
        <ProblemAlert error={error} />
        <div className="flex gap-2">
          <Button variant="danger" isPending={pending} onPress={confirm}>
            {confirmLabel}
          </Button>
          <Button variant="secondary" onPress={() => setOpen(false)}>
            {m.common_cancel}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
