import { type ReactNode, useState } from "react";
import { m } from "../i18n/messages.ts";
import { Button } from "./Button.tsx";
import { Dialog } from "./Dialog.tsx";
import { Icon } from "./Icon.tsx";

interface Option {
  value: string;
  label: string;
}

interface ChooseDialogProps {
  title: string;
  options: readonly Option[];
  value?: string | undefined;
  onChoose: (value: string) => void;
  onClose: () => void;
  children?: ReactNode;
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export function ChooseDialog({ title, options, value, onChoose, onClose, children }: ChooseDialogProps) {
  const [query, setQuery] = useState("");
  const shown = options.filter((option) => normalize(option.label).includes(normalize(query.trim())));
  return (
    <Dialog title={title} onClose={onClose} actions={<Button onClick={onClose}>{m.common_cancel}</Button>}>
      {options.length > 8 && (
        <input
          type="search"
          className="input"
          aria-label={m.common_filter}
          placeholder={m.common_filter}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      )}
      <div className="options" role="listbox" aria-label={title}>
        {shown.map((option) => (
          <button
            key={option.value}
            type="button"
            role="option"
            className="option"
            aria-checked={option.value === value || undefined}
            aria-selected={option.value === value}
            onClick={() => {
              onClose();
              onChoose(option.value);
            }}
          >
            <span className="grow">{option.label}</span>
            {option.value === value && <Icon name="check" />}
          </button>
        ))}
      </div>
      {children}
    </Dialog>
  );
}

interface ChooseButtonProps {
  label: string;
  options: readonly Option[];
  value: string;
  onChoose: (value: string) => void;
}

export function ChooseButton({ label, options, value, onChoose }: ChooseButtonProps) {
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value)?.label ?? value;
  return (
    <>
      <button
        type="button"
        className="btn btn-secondary btn-sm btn-dropdown"
        aria-haspopup="dialog"
        aria-label={`${label}: ${current}`}
        onClick={() => setOpen(true)}
      >
        <span className="label">{current}</span>
        <Icon name="down" />
      </button>
      {open && (
        <ChooseDialog
          title={label}
          options={options}
          value={value}
          onChoose={onChoose}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
