import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";

export function RecoveryCodes({ codes }: { codes: string[] }) {
  const text = codes.join("\n");

  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    link.download = "recovery-codes.txt";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">{m.security_recovery_codes_description}</p>
      <ul aria-label={m.security_recovery_codes} className="grid grid-cols-2 gap-2 font-mono text-sm">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button variant="secondary" onPress={() => navigator.clipboard.writeText(text)}>
          {m.common_copy}
        </Button>
        <Button variant="secondary" onPress={download}>
          {m.common_download}
        </Button>
      </div>
    </div>
  );
}
