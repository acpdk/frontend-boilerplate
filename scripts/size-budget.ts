import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const BUDGET_BYTES = 150 * 1024;
const client = new URL("../dist/client/", import.meta.url);

const html = readFileSync(new URL("index.html", client), "utf8");
const initial = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map((match) => match[1] ?? "");
const bytes = initial.reduce((total, path) => total + gzipSync(readFileSync(new URL(path, client))).length, 0);

process.stdout.write(`Initial JavaScript: ${(bytes / 1024).toFixed(1)} KB gzip of ${BUDGET_BYTES / 1024} KB\n`);
if (bytes > BUDGET_BYTES) {
  process.exitCode = 1;
}
