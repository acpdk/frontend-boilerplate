const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface Turnstile {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      theme: "auto" | "light" | "dark";
      callback: (token: string) => void;
      "error-callback": () => void;
    },
  ): string;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let loading: Promise<Turnstile> | undefined;

export const turnstileSiteKey: string | undefined = import.meta.env.VITE_TURNSTILE_SITE_KEY;

export function loadTurnstile(): Promise<Turnstile> {
  const current =
    loading ??
    new Promise<Turnstile>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile unavailable")));
      script.onerror = () => reject(new Error("Turnstile unavailable"));
      document.head.append(script);
    }).catch((error: unknown) => {
      loading = undefined;
      throw error;
    });
  loading = current;
  return current;
}
