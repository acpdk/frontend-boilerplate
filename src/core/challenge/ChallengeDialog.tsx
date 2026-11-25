import { useEffect, useRef, useState } from "react";
import { m } from "../i18n/messages.ts";
import type { Retry } from "../session/recovery.ts";
import { Alert } from "../ui/Alert.tsx";
import { Button } from "../ui/Button.tsx";
import { Dialog } from "../ui/Dialog.tsx";
import { loadTurnstile, turnstileSiteKey } from "./turnstile.ts";

export function ChallengeDialog({ finish }: { finish: (retry: Retry | undefined) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = container.current;
    const sitekey = turnstileSiteKey;
    if (!sitekey || !element) {
      finish(undefined);
      return;
    }
    let active = true;
    let remove = () => {};
    loadTurnstile()
      .then((turnstile) => {
        if (!active) {
          return;
        }
        const widget = turnstile.render(element, {
          sitekey,
          theme: "auto",
          callback: (token) => finish({ headers: { "x-turnstile-token": token } }),
          "error-callback": () => setFailed(true),
        });
        remove = () => turnstile.remove(widget);
      })
      .catch(() => setFailed(true));
    return () => {
      active = false;
      remove();
    };
  }, [finish]);

  return (
    <Dialog title={m.challenge_title} isOpen onOpenChange={() => finish(undefined)}>
      <p className="text-sm text-muted">{m.challenge_description}</p>
      <div ref={container} className="min-h-16" />
      {failed && <Alert>{m.problem_challenge}</Alert>}
      <Button variant="secondary" onPress={() => finish(undefined)}>
        {m.common_cancel}
      </Button>
    </Dialog>
  );
}
