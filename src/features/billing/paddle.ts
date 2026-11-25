import type { Environments, Paddle, PaddleEventData } from "@paddle/paddle-js";

const token: string | undefined = import.meta.env.VITE_PADDLE_CLIENT_TOKEN;
const environment: Environments = import.meta.env.VITE_PADDLE_ENVIRONMENT === "production" ? "production" : "sandbox";

const listeners = new Set<(event: PaddleEventData) => void>();
let loading: Promise<Paddle | undefined> | undefined;

export const billingConfigured = (): boolean => Boolean(token);

export function loadPaddle(): Promise<Paddle | undefined> {
  if (!token) {
    return Promise.resolve(undefined);
  }
  loading ??= import("@paddle/paddle-js").then(({ initializePaddle }) =>
    initializePaddle({
      environment,
      token,
      eventCallback: (event) => {
        for (const listener of listeners) {
          listener(event);
        }
      },
    }),
  );
  return loading;
}

export function onPaddleEvent(listener: (event: PaddleEventData) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
