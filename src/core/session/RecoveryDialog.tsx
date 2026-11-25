import { lazy, Suspense } from "react";
import { usePendingRecovery } from "./recovery.ts";

const StepUpDialog = lazy(() => import("./StepUpDialog.tsx").then(({ StepUpDialog }) => ({ default: StepUpDialog })));

const ChallengeDialog = lazy(() =>
  import("../challenge/ChallengeDialog.tsx").then(({ ChallengeDialog }) => ({ default: ChallengeDialog })),
);

export function RecoveryDialog() {
  const pending = usePendingRecovery();
  return (
    <Suspense fallback={null}>
      {pending?.kind === "step-up" && <StepUpDialog finish={pending.finish} />}
      {pending?.kind === "challenge" && <ChallengeDialog finish={pending.finish} />}
    </Suspense>
  );
}
