import { LinkedAccountsSection } from "./LinkedAccountsSection.tsx";
import { PasskeysSection } from "./PasskeysSection.tsx";
import { PasswordSection } from "./PasswordSection.tsx";
import { SecurityLogSection } from "./SecurityLogSection.tsx";
import { SessionsSection } from "./SessionsSection.tsx";
import { TwoFactorSection } from "./TwoFactorSection.tsx";

export function SecurityPage() {
  return (
    <div className="flex flex-col gap-6">
      <PasskeysSection />
      <TwoFactorSection />
      <PasswordSection />
      <LinkedAccountsSection />
      <SessionsSection />
      <SecurityLogSection />
    </div>
  );
}
