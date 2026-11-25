import { Link, Outlet } from "@tanstack/react-router";
import { m } from "#src/core/i18n/messages.ts";

const tabs = [
  { to: "/settings/profile", label: () => m.settings_profile },
  { to: "/settings/security", label: () => m.settings_security },
  { to: "/settings/privacy", label: () => m.settings_privacy },
] as const;

export function SettingsLayout() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">{m.settings_title}</h1>
      <nav className="flex gap-4 border-b border-line">
        {tabs.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            className="-mb-px border-b-2 border-transparent pb-2 text-muted [&.active]:border-accent [&.active]:text-ink"
          >
            {tab.label()}
          </Link>
        ))}
      </nav>
      <Outlet />
    </main>
  );
}
