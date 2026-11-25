import { en as productEn } from "#src/app/messages/en.ts";
import { en as coreEn } from "./en.ts";

export type Locale = "en" | "es";

const locales: readonly Locale[] = ["en", "es"];

const fallback = { ...coreEn, ...productEn };

export type Messages = typeof fallback;

export type MessageKey = { [K in keyof Messages]: Messages[K] extends string ? K : never }[keyof Messages];

export let m: Messages = fallback;

export let locale: Locale = "en";

export async function loadLocale(): Promise<void> {
  locale = detectLocale();
  if (locale === "es") {
    const [core, product] = await Promise.all([import("./es.ts"), import("#src/app/messages/es.ts")]);
    m = { ...core.es, ...product.es };
  }
  document.documentElement.lang = locale;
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
