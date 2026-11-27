import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link, Outlet, useMatches, useParams, useRouter } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { product } from "#src/app/product.ts";
import { isLocale, locale, m, setLocale } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { classes, IconButton } from "#src/core/ui/Button.tsx";
import { Icon } from "#src/core/ui/Icon.tsx";
import { Wordmark } from "#src/core/ui/Wordmark.tsx";
import { defaultOrg } from "../orgs/active-org.ts";
import { OrgSwitcher } from "../orgs/OrgSwitcher.tsx";
import { orgQuery, orgsQuery } from "../orgs/queries.ts";

const Palette = lazy(() => import("./Palette.tsx").then(({ Palette }) => ({ default: Palette })));

export function AppLayout() {
  const router = useRouter();
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: orgs } = useSuspenseQuery(orgsQuery);
  const params = useParams({ strict: false });
  const orgId = params.orgId ?? defaultOrg(orgs)?.id;
  const { data: org } = useQuery({ ...orgQuery(orgId ?? ""), enabled: orgId !== undefined });
  const page = useMatches({ select: (matches) => matches.some((match) => match.staticData.page) });
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const navigation = product.navigation.filter(
    (item) => !item.permission || org?.permissions.includes(item.permission),
  );

  useEffect(() => {
    if (isLocale(me.locale) && me.locale !== locale) {
      void setLocale(me.locale);
    }
  }, [me.locale]);

  useEffect(() => {
    if (!drawer) {
      return;
    }
    const close = (event: Event) => {
      const inside = event.target instanceof Element && event.target.closest(".nav");
      if ((event instanceof KeyboardEvent && event.key === "Escape") || (event.type === "pointerdown" && !inside)) {
        setDrawer(false);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [drawer]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || document.querySelector("dialog[open]")) {
        return;
      }
      if (event.key === "k") {
        event.preventDefault();
        setPalette(true);
      } else if (event.key === ",") {
        event.preventDefault();
        void router.navigate({ to: "/settings" });
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <div className="screen" id="screen-main">
      {page ? (
        <Outlet />
      ) : (
        <>
          <header className="bar">
            <IconButton
              icon="menu"
              label={m.shell_menu}
              className="only-narrow"
              aria-expanded={drawer}
              onClick={() => setDrawer(true)}
            />
            <Wordmark />
            <div className="bar-actions">
              <IconButton icon="command" label={m.shell_commands} onClick={() => setPalette(true)} />
              <Link to="/settings" className="icon-btn" aria-label={m.settings_title} title={m.settings_title}>
                <Icon name="gear" />
              </Link>
            </div>
          </header>
          <div className="shell">
            <nav className={classes("nav", drawer && "open")} aria-label={m.shell_navigation}>
              <OrgSwitcher currentId={params.orgId} />
              <hr className="nav-sep" />
              {orgId &&
                navigation.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    params={{ orgId }}
                    activeOptions={{ exact: true }}
                    className="nav-item"
                    onClick={() => setDrawer(false)}
                  >
                    {item.icon && <Icon name={item.icon} />}
                    <span>{m[item.label]}</span>
                  </Link>
                ))}
            </nav>
            <div className="scrim" />
            <main className="view">
              <div className="view-inner">
                <Outlet />
              </div>
            </main>
          </div>
        </>
      )}
      {palette && (
        <Suspense fallback={null}>
          <Palette org={org} onClose={() => setPalette(false)} />
        </Suspense>
      )}
    </div>
  );
}
