import { type ReactNode, useEffect, useId, useRef } from "react";

interface DialogProps {
  title: string;
  description?: string;
  onClose: () => void;
  dismissable?: boolean;
  actions?: ReactNode;
  children?: ReactNode;
}

export function Dialog({ title, description, onClose, dismissable = true, actions, children }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  useEffect(() => {
    const node = dialog.current;
    if (!node) {
      return;
    }
    let pressedOutside = false;
    const press = (event: PointerEvent) => {
      pressedOutside = event.target === node;
    };
    const click = (event: MouseEvent) => {
      if (dismissable && pressedOutside && event.target === node) {
        onClose();
      }
    };
    const cancel = (event: Event) => {
      event.preventDefault();
      if (dismissable) {
        onClose();
      }
    };
    node.addEventListener("pointerdown", press);
    node.addEventListener("click", click);
    node.addEventListener("cancel", cancel);
    return () => {
      node.removeEventListener("pointerdown", press);
      node.removeEventListener("click", click);
      node.removeEventListener("cancel", cancel);
    };
  }, [dismissable, onClose]);

  return (
    <dialog ref={dialog} className="sheet" aria-labelledby={id}>
      <header className="sheet-head">
        <h2 id={id}>{title}</h2>
        {description && <p>{description}</p>}
      </header>
      <div className="sheet-body">{children}</div>
      {actions && <footer className="sheet-foot">{actions}</footer>}
    </dialog>
  );
}
