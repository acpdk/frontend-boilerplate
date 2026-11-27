import { m } from "#src/core/i18n/messages.ts";
import { Page } from "#src/core/ui/Page.tsx";
import { LinkedAccountsSection } from "./LinkedAccountsSection.tsx";
import { PasskeysSection } from "./PasskeysSection.tsx";
import { PasswordSection } from "./PasswordSection.tsx";
import { SecurityLogSection } from "./SecurityLogSection.tsx";
import { SessionsSection } from "./SessionsSection.tsx";
import { TwoFactorSection } from "./TwoFactorSection.tsx";

export function SecurityPage() {
  return (
    <Page title={m.settings_security} parent="/settings">
      <PasskeysSection />
      <TwoFactorSection />
      <PasswordSection />
      <LinkedAccountsSection />
      <SessionsSection />
      <SecurityLogSection />
    </Page>
  );
}
