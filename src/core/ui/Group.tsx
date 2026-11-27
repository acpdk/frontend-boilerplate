import { Link, type LinkProps } from "@tanstack/react-router";
import { type ReactNode, useId } from "react";
import { classes } from "./Button.tsx";

interface GroupProps {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}

export function Group({ title, description, action, children }: GroupProps) {
  const id = useId();
  return (
    <section className="group" aria-labelledby={title ? id : undefined}>
      {title && (
        <div className="group-head">
          <h3 id={id}>{title}</h3>
          {action}
        </div>
      )}
      {description && <p className="hint">{description}</p>}
      {children}
    </section>
  );
}

interface RowProps {
  title: ReactNode;
  sub?: ReactNode;
  wrap?: boolean;
  children?: ReactNode;
}

export function Row({ title, sub, wrap, children }: RowProps) {
  return (
    <li>
      <div className="row-item">
        <div className="row-main">
          <span className="row-title">{title}</span>
          {sub && <span className={classes("row-sub", wrap && "wrap")}>{sub}</span>}
        </div>
        {children}
      </div>
    </li>
  );
}

interface SettingProps {
  label: string;
  hint?: ReactNode;
  htmlFor?: string;
  className?: string;
  children?: ReactNode;
}

export function Setting({ label, hint, htmlFor, className, children }: SettingProps) {
  const text = (
    <>
      <span>{label}</span>
      {hint && <small>{hint}</small>}
    </>
  );
  return (
    <div className={classes("setting", className)}>
      {htmlFor ? (
        <label className="text" htmlFor={htmlFor}>
          {text}
        </label>
      ) : (
        <span className="text">{text}</span>
      )}
      {children}
    </div>
  );
}

export function LinkRow({ label, value, ...link }: LinkProps & { label: string; value?: string | undefined }) {
  return (
    <Link {...link} className="setting link">
      <span className="text">
        <span>{label}</span>
      </span>
      {value && <span className="value">{value}</span>}
    </Link>
  );
}
