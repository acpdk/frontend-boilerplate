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

interface ActiveRecovery extends PendingRecovery {
  waiting: ((retry: Retry | undefined) => void)[];
}

let pending: ActiveRecovery | undefined;
const listeners = new Set<() => void>();

export function recover(problem: Problem): Promise<Retry | undefined> {
  const kind = kinds[problem.code];
  return new Promise((resolve) => {
    if (kind === undefined) {
      resolve(undefined);
    } else if (pending?.kind === "step-up" && kind === "step-up") {
      pending.waiting.push(resolve);
    } else if (pending) {
      resolve(undefined);
    } else {
      const current: ActiveRecovery = {
        kind,
        waiting: [resolve],
        finish: (retry) => {
          if (pending !== current) {
            return;
          }
          pending = undefined;
          notify();
          for (const waiter of current.waiting) {
            waiter(retry);
          }
        },
      };
      pending = current;
      notify();
    }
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
