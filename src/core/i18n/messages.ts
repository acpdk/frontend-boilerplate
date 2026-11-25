import { useSyncExternalStore } from "react";
import { en as productEn } from "#src/app/messages/en.ts";
import { en as coreEn } from "./en.ts";

export type Locale = "en" | "es";

export const locales: readonly Locale[] = ["en", "es"];

const fallback = { ...coreEn, ...productEn };

export type Messages = typeof fallback;

export type MessageKey = { [K in keyof Messages]: Messages[K] extends string ? K : never }[keyof Messages];

export let m: Messages = fallback;

export let locale: Locale = "en";

const listeners = new Set<() => void>();

export const isLocale = (value: string): value is Locale => value === "en" || value === "es";

export async function loadLocale(): Promise<void> {
  await apply(detectLocale());
}

export async function setLocale(next: Locale): Promise<void> {
  try {
    localStorage.setItem("locale", next);
  } catch {}
  await apply(next);
}

export function useLocale(): Locale {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => locale,
  );
}

async function apply(next: Locale): Promise<void> {
  if (next === "es") {
    const [core, product] = await Promise.all([import("./es.ts"), import("#src/app/messages/es.ts")]);
    m = { ...core.es, ...product.es };
  } else {
    m = fallback;
  }
  locale = next;
  document.documentElement.lang = next;
  for (const listener of listeners) {
    listener();
  }
}

function detectLocale(): Locale {
  for (const tag of [storedLocale(), ...navigator.languages]) {
    const match = locales.find((candidate) => tag?.toLowerCase().startsWith(candidate));
    if (match) {
      return match;
    }
  }
  return "en";
}

function storedLocale(): string | undefined {
  try {
    return localStorage.getItem("locale") ?? undefined;
  } catch {
    return undefined;
  }
}
