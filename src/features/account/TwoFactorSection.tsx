import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { m } from "#src/core/i18n/messages.ts";
import { meQuery } from "#src/core/session/queries.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { Group, Setting } from "#src/core/ui/Group.tsx";
import { ProblemAlert } from "#src/core/ui/ProblemAlert.tsx";
import { useDisableTotp } from "./queries.ts";

export function TwoFactorSection() {
  const { data: me } = useSuspenseQuery(meQuery);
  const disable = useDisableTotp();

  return (
    <Group title={m.security_two_factor_title}>
      <div className="group-body">
        <Setting
          label={m.security_two_factor_description}
          hint={me.mfa_enabled ? m.security_two_factor_on : m.security_two_factor_off}
        >
          {me.mfa_enabled ? (
            <Button size="sm" pending={disable.isPending} onClick={() => disable.mutate()}>
              {m.security_two_factor_disable}
            </Button>
          ) : (
            <Link to="/settings/two-factor" className="btn btn-secondary btn-sm">
              {m.security_two_factor_enable}
            </Link>
          )}
        </Setting>
      </div>
      <ProblemAlert error={disable.error} />
    </Group>
  );
}
