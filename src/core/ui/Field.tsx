import {
  type InputHTMLAttributes,
  type InvalidEvent,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useId,
  useState,
} from "react";
import { classes } from "./Button.tsx";
import { Icon } from "./Icon.tsx";

interface FieldProps {
  label: string;
  description?: string | undefined;
  children: (props: {
    id: string;
    "aria-describedby"?: string;
    onInvalid: InvalidHandler;
    onInput: () => void;
  }) => ReactNode;
}

type InvalidHandler = (event: InvalidEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;

function Field({ label, description, children }: FieldProps) {
  const id = useId();
  const [error, setError] = useState("");
  const hint = error || description;
  const onInvalid: InvalidHandler = (event) => {
    event.preventDefault();
    const control = event.currentTarget;
    setError(control.validationMessage);
    if (control.form?.querySelector(":invalid") === control) {
      control.focus();
    }
  };
  return (
    <div className={classes("field", error !== "" && "is-error")}>
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        ...(hint ? { "aria-describedby": `${id}-hint` } : {}),
        onInvalid,
        onInput: () => setError(""),
      })}
      {hint && (
        <span className="hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
    </div>
  );
}

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  description?: string | undefined;
}

export function TextField({ label, description, ...props }: TextFieldProps) {
  return (
    <Field label={label} description={description}>
      {(field) => <input {...props} {...field} />}
    </Field>
  );
}

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  description?: string | undefined;
}

export function TextArea({ label, description, ...props }: TextAreaProps) {
  return (
    <Field label={label} description={description}>
      {(field) => <textarea rows={4} {...props} {...field} />}
    </Field>
  );
}

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: readonly { value: string; label: string }[];
}

export function SelectField({ label, options, ...props }: SelectFieldProps) {
  return (
    <Field label={label}>
      {(field) => (
        <select {...props} {...field}>
          <Options options={options} />
        </select>
      )}
    </Field>
  );
}

export function Options({ options }: { options: readonly { value: string; label: string }[] }) {
  return options.map((option) => (
    <option key={option.value} value={option.value}>
      {option.label}
    </option>
  ));
}

interface CheckListProps {
  label: string;
  name: string;
  options: readonly { value: string; label: string }[];
  defaultValue?: readonly string[] | undefined;
  disabled?: boolean | undefined;
}

export function CheckList({ label, name, options, defaultValue = [], disabled }: CheckListProps) {
  return (
    <fieldset className="choices" disabled={disabled}>
      <legend>{label}</legend>
      {options.map((option) => (
        <label key={option.value} className="check-box">
          <input
            type="checkbox"
            name={name}
            value={option.value}
            defaultChecked={defaultValue.includes(option.value)}
          />
          <span className="check">
            <Icon name="check" />
          </span>
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
