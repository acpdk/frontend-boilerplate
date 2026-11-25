import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const BUDGET_BYTES = 150 * 1024;
const client = new URL("../dist/client/", import.meta.url);
const assets = new URL("assets/", client);
const files = readdirSync(assets).filter((file) => file.endsWith(".js"));

const staticImports = (file: string) =>
  [...readFileSync(new URL(file, assets), "utf8").matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)].map(
    (match) => match[1] ?? "",
  );

function closure(roots: string[]): Set<string> {
  const seen = new Set<string>();
  const pending = [...roots];
  for (let file = pending.pop(); file !== undefined; file = pending.pop()) {
    if (!seen.has(file)) {
      seen.add(file);
      pending.push(...staticImports(file));
    }
  }
  return seen;
}

const html = readFileSync(new URL("index.html", client), "utf8");
const entry = [...html.matchAll(/(?:src|href)="\/assets\/([^"]+\.js)"/g)].map((match) => match[1] ?? "");
const routeChunks = (prefixes: string[]) => files.filter((file) => prefixes.some((prefix) => file.startsWith(prefix)));

const landings = {
  "sign-in": routeChunks(["sign-in-"]),
  "signed-in home": routeChunks(["_authenticated-", "(app)-"]),
};

for (const [name, routes] of Object.entries(landings)) {
  const bytes = [...closure([...entry, ...routes])].reduce(
    (total, file) => total + gzipSync(readFileSync(new URL(file, assets))).length,
    0,
  );
  process.stdout.write(`First load, ${name}: ${(bytes / 1024).toFixed(1)} KB gzip of ${BUDGET_BYTES / 1024} KB\n`);
  if (routes.length === 0 || bytes > BUDGET_BYTES) {
    process.exitCode = 1;
  }
}
