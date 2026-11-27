import { m } from "#src/core/i18n/messages.ts";
import { Button } from "#src/core/ui/Button.tsx";
import { copyText } from "#src/core/ui/copy.ts";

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
    <div className="stack">
      <p className="page-lead">{m.security_recovery_codes_description}</p>
      <ul aria-label={m.security_recovery_codes} className="code-text">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="row">
        <Button onClick={() => copyText(text)}>{m.common_copy}</Button>
        <Button onClick={download}>{m.common_download}</Button>
      </div>
    </div>
  );
}
