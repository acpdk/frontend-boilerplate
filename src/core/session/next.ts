const ORIGIN = "https://next.invalid";

export function safeNext(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }
  const url = new URL(value, ORIGIN);
  return url.origin === ORIGIN ? url.pathname + url.search + url.hash : "/";
}

export function signInPath(location: Pick<Location, "pathname" | "search">): string {
  const next = location.pathname + location.search;
  return next === "/" ? "/sign-in" : `/sign-in?${new URLSearchParams({ next })}`;
}
