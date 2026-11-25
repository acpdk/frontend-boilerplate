import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link, Outlet, useParams } from "@tanstack/react-router";
import { useEffect } from "react";
import { product } from "#src/app/product.ts";
import { isLocale, locale, m, setLocale } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { useSignOut } from "#src/core/session/sign-out.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { defaultOrg } from "../orgs/active-org.ts";
import { OrgSwitcher } from "../orgs/OrgSwitcher.tsx";
import { orgQuery, orgsQuery } from "../orgs/queries.ts";

export function AppLayout() {
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: orgs } = useSuspenseQuery(orgsQuery);
  const signOut = useSignOut();
  const params = useParams({ strict: false });
  const orgId = params.orgId ?? defaultOrg(orgs)?.id;
  const { data: org } = useQuery({ ...orgQuery(orgId ?? ""), enabled: orgId !== undefined });
  const navigation = product.navigation.filter(
    (item) => !item.permission || org?.permissions.includes(item.permission),
  );

  useEffect(() => {
    if (isLocale(me.locale) && me.locale !== locale) {
      void setLocale(me.locale);
    }
  }, [me.locale]);

  return (
    <div className="min-h-dvh">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line px-6 py-3">
        <span className="font-semibold">{m[product.name]}</span>
        <OrgSwitcher currentId={params.orgId} />
        {orgId && (
          <nav className="flex flex-1 flex-wrap gap-4">
            {navigation.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                params={{ orgId }}
                activeOptions={{ exact: true }}
                className="text-muted hover:text-ink [&.active]:text-ink"
              >
                {m[item.label]}
              </Link>
            ))}
            <Link to="/o/$orgId/settings" params={{ orgId }} className="text-muted hover:text-ink [&.active]:text-ink">
              {m.org_settings}
            </Link>
          </nav>
        )}
        <Link to="/settings" className="text-sm text-muted hover:text-ink">
          {me.email}
        </Link>
        <Button variant="secondary" onPress={() => signOut.mutate()} isPending={signOut.isPending}>
          {m.auth_sign_out}
        </Button>
      </header>
      <Outlet />
    </div>
  );
}
