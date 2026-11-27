import { useSuspenseQuery } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { product } from "#src/app/product.ts";
import { m } from "#src/core/i18n/messages.ts";
import { Icon, type IconName } from "#src/core/ui/Icon.tsx";
import { saveTheme } from "#src/core/ui/theme.ts";
import { orgPages } from "../orgs/pages.ts";
import { orgsQuery } from "../orgs/queries.ts";

interface Entry {
  group: string;
  icon: IconName;
  title: string;
  run: () => void;
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

interface PaletteProps {
  org: { id: string; owner: boolean; permissions: readonly string[] } | undefined;
  onClose: () => void;
}

export function Palette({ org, onClose }: PaletteProps) {
  const router = useRouter();
  const { data: orgs } = useSuspenseQuery(orgsQuery);
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const id = useId();
  const go = (path: string) => () => router.history.push(path);
  const entries: Entry[] = [
    ...(org
      ? product.navigation
          .filter((item) => !item.permission || org.permissions.includes(item.permission))
          .map((item) => ({
            group: m.palette_go,
            icon: item.icon ?? "folder",
            title: m[item.label],
            run: go(item.to.replace("$orgId", org.id)),
          }))
      : []),
    ...orgs.map((org) => ({ group: m.org_list, icon: "folder" as const, title: org.name, run: go(`/o/${org.id}`) })),
    { group: m.settings_title, icon: "gear", title: m.settings_title, run: go("/settings") },
    { group: m.settings_title, icon: "shield", title: m.settings_security, run: go("/settings/security") },
    { group: m.settings_title, icon: "lock", title: m.settings_privacy, run: go("/settings/privacy") },
    ...orgPages(org).map((page) => ({
      group: m.org_settings,
      icon: page.icon,
      title: m[page.label],
      run: go(`/o/${org?.id}/settings/${page.path}`),
    })),
    { group: m.settings_appearance, icon: "sun", title: m.theme_use_light, run: () => saveTheme("light") },
    { group: m.settings_appearance, icon: "moon", title: m.theme_use_dark, run: () => saveTheme("dark") },
    { group: m.settings_appearance, icon: "devices", title: m.theme_use_auto, run: () => saveTheme("auto") },
  ];
  const needle = normalize(query.trim());
  const shown = entries.filter((entry) => normalize(`${entry.title} ${entry.group}`).includes(needle));
  const active = Math.min(selected, shown.length - 1);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  useEffect(() => {
    document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [id, active]);

  function choose(entry: Entry | undefined) {
    if (entry) {
      onClose();
      entry.run();
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setSelected((active + step + shown.length) % Math.max(shown.length, 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(shown[active]);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="cmdk"
      aria-label={m.shell_commands}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="q">
        <Icon name="search" />
        <input
          role="combobox"
          aria-expanded="true"
          aria-controls={id}
          aria-label={m.palette_search}
          aria-activedescendant={shown.length > 0 ? `${id}-${active}` : undefined}
          placeholder={m.palette_placeholder}
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelected(0);
          }}
          onKeyDown={onKeyDown}
        />
        <kbd>Esc</kbd>
      </div>
      <ul id={id} role="listbox" aria-label={m.palette_results}>
        {shown.length === 0 && <li className="none">{m.palette_empty}</li>}
        {shown.map((entry, index) => (
          <PaletteOption
            key={`${entry.group}-${entry.title}`}
            entry={entry}
            id={`${id}-${index}`}
            heading={entry.group !== shown[index - 1]?.group}
            selected={index === active}
            onHover={() => setSelected(index)}
            onChoose={() => choose(entry)}
          />
        ))}
      </ul>
    </dialog>
  );
}

interface PaletteOptionProps {
  entry: Entry;
  id: string;
  heading: boolean;
  selected: boolean;
  onHover: () => void;
  onChoose: () => void;
}

function PaletteOption({ entry, id, heading, selected, onHover, onChoose }: PaletteOptionProps) {
  return (
    <>
      {heading && (
        <li className="grp" role="presentation">
          {entry.group}
        </li>
      )}
      <li id={id} className="opt" role="option" aria-selected={selected} onPointerMove={onHover} onClick={onChoose}>
        <span className="ico">
          <Icon name={entry.icon} />
        </span>
        <span className="title">{entry.title}</span>
      </li>
    </>
  );
}
