import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const source = resolve(process.argv[2] ?? process.env.DESIGN_DIR ?? "../diseno-base");
const target = resolve("src/core/ui/dk");

const files = {
  "tokens/tokens.css": "tokens.css",
  "web/kit/kit.css": "kit/kit.css",
  "web/fonts/hanken-grotesk.woff2": "fonts/hanken-grotesk.woff2",
  "web/fonts/ibm-plex-mono-500.woff2": "fonts/ibm-plex-mono-500.woff2",
  "web/fonts/LICENSE.txt": "fonts/LICENSE.txt",
};

for (const [from, to] of Object.entries(files)) {
  mkdirSync(dirname(join(target, to)), { recursive: true });
  copyFileSync(join(source, from), join(target, to));
}

const iconsSource = readFileSync(join(source, "web/kit/js/icons.js"), "utf8");
const paths = iconsSource.slice(iconsSource.indexOf("{"), iconsSource.indexOf("};") + 1);
const icons = [...paths.matchAll(/^\s+(\w+): '(.*)',$/gm)].map(([, name, markup]) => {
  const shapes = [...(markup ?? "").matchAll(/<(\w+) ([^>]*?)\/>/g)].map(([, tag, attributes]) => {
    const props = Object.fromEntries([...(attributes ?? "").matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
    return [tag, props];
  });
  return `  ${name}: ${JSON.stringify(shapes)},`;
});
writeFileSync(
  join(target, "icons.ts"),
  `export const icons = {\n${icons.join("\n")}\n} as const;\n\nexport type IconName = keyof typeof icons;\n`,
);

const commit = execFileSync("git", ["-C", source, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
writeFileSync(join(target, "design.lock"), `${commit}\n`);
process.stdout.write(`DK design ${commit.slice(0, 7)}: ${icons.length} icons\n`);
