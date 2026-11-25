import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, Outlet } from "@tanstack/react-router";
import { useEffect } from "react";
import { product } from "#src/app/product.ts";
import { isLocale, locale, m, setLocale } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { useSignOut } from "#src/core/session/sign-out.ts";
import { Button } from "#src/core/ui/Button.tsx";

export function AppLayout() {
  const { data: me } = useSuspenseQuery(meQuery);
  const signOut = useSignOut();

  useEffect(() => {
    if (isLocale(me.locale) && me.locale !== locale) {
      void setLocale(me.locale);
    }
  }, [me.locale]);

  return (
    <div className="min-h-dvh">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line px-6 py-3">
        <span className="font-semibold">{m[product.name]}</span>
        <nav className="flex flex-1 gap-4">
          {product.navigation.map((item) => (
            <Link key={item.to} to={item.to} className="text-muted hover:text-ink [&.active]:text-ink">
              {m[item.label]}
            </Link>
          ))}
        </nav>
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
