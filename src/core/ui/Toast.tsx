import { type CSSProperties, useEffect, useState, useSyncExternalStore } from "react";
import { classes } from "./Button.tsx";
import { Icon } from "./Icon.tsx";

interface Message {
  id: number;
  text: string;
  error: boolean;
}

let current: Message | null = null;
let next = 0;
const listeners = new Set<() => void>();

export function toast(text: string, { error = false } = {}): void {
  current = { id: ++next, text, error };
  for (const listener of listeners) {
    listener();
  }
}

function dismiss(id: number): void {
  if (current?.id === id) {
    current = null;
    for (const listener of listeners) {
      listener();
    }
  }
}

export function Toaster() {
  const message = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );
  return message && <Toast key={message.id} message={message} />;
}

function Toast({ message }: { message: Message }) {
  const [shown, setShown] = useState(false);
  const life = message.error ? 6000 : 4000;

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true));
    const hide = setTimeout(() => setShown(false), life);
    const remove = setTimeout(() => dismiss(message.id), life + 200);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(hide);
      clearTimeout(remove);
    };
  }, [message.id, life]);

  return (
    <div
      role={message.error ? "alert" : "status"}
      className={classes("toast", shown && "show", message.error && "error")}
      style={{ "--life": `${life}ms` } as CSSProperties}
    >
      <Icon name={message.error ? "alert" : "check"} />
      <span className="msg">{message.text}</span>
      <i className="life" />
    </div>
  );
}
