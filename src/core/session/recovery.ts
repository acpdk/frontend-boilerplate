import { useSyncExternalStore } from "react";
import type { Problem } from "../api/problem.ts";

export type RecoveryKind = "step-up" | "challenge";

export interface Retry {
  headers: Record<string, string>;
}

export interface PendingRecovery {
  kind: RecoveryKind;
  finish: (retry: Retry | undefined) => void;
}

const kinds: Record<string, RecoveryKind> = {
  "step-up-required": "step-up",
  "challenge-required": "challenge",
};

let pending: PendingRecovery | undefined;
const listeners = new Set<() => void>();

export function recover(problem: Problem): Promise<Retry | undefined> {
  const kind = kinds[problem.code];
  if (kind === undefined || pending !== undefined) {
    return Promise.resolve(undefined);
  }
  return new Promise((resolve) => {
    pending = {
      kind,
      finish: (retry) => {
        pending = undefined;
        notify();
        resolve(retry);
      },
    };
    notify();
  });
}

export const pendingRecovery = (): PendingRecovery | undefined => pending;

export function usePendingRecovery(): PendingRecovery | undefined {
  return useSyncExternalStore(subscribe, pendingRecovery);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}
