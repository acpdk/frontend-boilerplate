import { QueryCache, QueryClient } from "@tanstack/react-query";
import { signInPath } from "../session/next.ts";
import { isProblem, Problem } from "./problem.ts";

const MAX_RETRIES = 3;

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (isProblem(error, "unauthenticated") && query.state.data !== undefined) {
        queryClient.clear();
        globalThis.location.assign(signInPath(globalThis.location));
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (failures, error) => failures < MAX_RETRIES && isTransient(error),
      retryDelay: (attempt, error) =>
        error instanceof Problem && error.retryAfterSeconds ? error.retryAfterSeconds * 1000 : 1000 * 2 ** attempt,
    },
    mutations: {
      retry: false,
    },
  },
});

function isTransient(error: Error): boolean {
  return error instanceof TypeError || isProblem(error, "unavailable") || isProblem(error, "rate-limited");
}
