import { useEffect, useRef, useState } from "react";
import { m } from "../i18n/messages.ts";
import type { Retry } from "../session/recovery.ts";
import { Alert } from "../ui/Banner.tsx";
import { Button } from "../ui/Button.tsx";
import { Dialog } from "../ui/Dialog.tsx";
import { savedTheme } from "../ui/theme.ts";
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
          theme: savedTheme(),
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
    <Dialog
      title={m.challenge_title}
      description={m.challenge_description}
      onClose={() => finish(undefined)}
      actions={<Button onClick={() => finish(undefined)}>{m.common_cancel}</Button>}
    >
      <div ref={container} />
      {failed && <Alert>{m.problem_challenge}</Alert>}
    </Dialog>
  );
}
