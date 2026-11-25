import { readFileSync } from "node:fs";

interface DeployedConfig {
  routes?: { pattern: string }[];
  vars?: { ORIGIN_URL?: string };
}

interface Zone {
  id: string;
  name: string;
}

const config: DeployedConfig = JSON.parse(readFileSync(new URL("../dist/app/wrangler.json", import.meta.url), "utf8"));
const origin = new URL(config.vars?.ORIGIN_URL ?? "").hostname;
const hosts = (config.routes ?? []).map((route) => route.pattern);

const response = await fetch("https://api.cloudflare.com/client/v4/zones?per_page=50", {
  headers: { authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN ?? ""}` },
});
const { result: zones }: { result: Zone[] } = await response.json();

const zoneOf = (host: string) =>
  zones
    .filter((zone) => host === zone.name || host.endsWith(`.${zone.name}`))
    .sort((a, b) => b.name.length - a.name.length)[0]?.id;

const originZone = zoneOf(origin);
const mismatched = hosts.filter((host) => originZone === undefined || zoneOf(host) !== originZone);

if (hosts.length === 0 || mismatched.length > 0) {
  process.stderr.write(
    `${origin} must share a Cloudflare zone with: ${(mismatched.length ? mismatched : ["a route"]).join(", ")}\n`,
  );
  process.exitCode = 1;
}
