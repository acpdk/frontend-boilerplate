# Frontend Boilerplate

React single-page application for [`backend-boilerplate`](https://github.com/acpdk/backend-boilerplate), served from the backend's VPS by a hardened Caddy container that also proxies `/api/*` to the backend over its private Docker network. Cloudflare Tunnel is the only way in, so the browser talks to one origin and the session cookie never leaves it. Design and roadmap: [PLAN.md](PLAN.md).

Its interface is the DK design system ([docs/design.md](docs/design.md)). It ships every user-facing flow of the backend: sign-up and sign-in (password, magic link, passkeys, OIDC), two-step verification, account security, organizations with roles, invitations, API keys and audit log, Paddle billing with feature gating, and privacy (consents with GPC, exports, account deletion). [docs/adding-a-screen.md](docs/adding-a-screen.md) walks through adding a screen for a new backend module.

## Layout

| Path | Purpose |
|---|---|
| `src/core/` | API client, problems, query client, session, i18n, base UI |
| `src/core/ui/dk/` | DK design system: tokens, kit CSS, fonts and icons, synced from `diseno-base` |
| `src/features/` | Screens for each backend module |
| `src/routes/` | File routes. `_authenticated` guards everything below it |
| `src/app/`, `src/routes/**/(app)/` | Product code. Upstream never touches it |
| `openapi.json`, `openapi.lock` | Backend contract and the backend commit it comes from |
| `deploy/` | Caddyfile (headers, static files, `/api` proxy), compose stack and tunnel config for the VPS |
| `Dockerfile` | Caddy and the built SPA on the backend's distroless base image |

## Development

Requirements: Node.js 26 (`.nvmrc`), pnpm 12, and the backend running on `http://localhost:8080` with `APP_PUBLIC_ORIGIN=http://localhost:5173`.

```sh
pnpm install
pnpm dev
```

`pnpm dev` runs Vite and proxies `/api/*` to the backend. `pnpm build && pnpm preview` runs Caddy (2.11, installed locally) with the production `deploy/Caddyfile`, serving `dist/` with the real headers.

| Script | Does |
|---|---|
| `pnpm check` | Biome, TypeScript, Vitest |
| `pnpm api` | Regenerates `src/core/api/schema.d.ts` from `openapi.json` |
| `pnpm design` | Copies the DK tokens, kit, fonts and icons from `../diseno-base` |
| `pnpm build` | Production build and the 150 KB initial JavaScript budget |
| `pnpm e2e` | Playwright end-to-end tests against a running frontend and backend |
| `pnpm coverage` | Vitest with coverage; fails if it drops below today's floor (`vitest.config.ts`) |
| `pnpm verify` | What CI runs without Docker, except `zizmor`: `check`, the API types check, `build`, `coverage`, `pnpm audit` and the `openapi.lock` check |

## Guides

- [Adding a screen for a backend module](docs/adding-a-screen.md)
- [Design: the DK system](docs/design.md)
- [Upgrading from upstream](docs/upgrading.md)
- [Deployment on the VPS](docs/deployment.md)
- [Testing](docs/testing.md)

## Security notes

- Dependencies are adopted only after 14 days (60 for major versions), enforced by `pnpm-workspace.yaml` and Dependabot. Install scripts run only for `esbuild`.
- The CSP keeps scripts strict and allows inline styles, which Paddle.js needs. Fonts and icons are served from this origin. `PLAN.md` §8.1 lists why each third-party host is there.
- Tokens from email links and OIDC callbacks are removed from the URL in `main.tsx` before anything else runs.
- Trusted Types (`src/core/security/trusted-types.ts`): only the Turnstile and Paddle script URLs are allowed, and HTML only when it contains no `<`. Add new third-party scripts there and to the CSP, then load them under the production build: any violation fails the end-to-end tests.
- Step-up and Turnstile challenges are retried by the API client (`src/core/api/client.ts`), so screens never handle them.

## Continuous integration

CI runs in two tiers on GitHub-hosted runners. Every job is a required check on `main`.

| Tier | When | What it runs |
|------|------|--------------|
| `ci-fast` | every pull request to `main` and the merge queue | Biome, TypeScript, Vitest, the generated API types and the production build (`check`), and gitleaks over the history (`secrets`) |
| `ci-full` | every pull request to `main`, the merge queue and every night | the container image with its Caddy configuration, `pnpm audit`, the OpenAPI lock check and `zizmor`, and test coverage (`pnpm coverage`) |

The nightly run checks `main` against new advisories and base images even when nothing changed.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report security issues privately, as [SECURITY.md](SECURITY.md) explains. Known limits and shortcuts are listed in [docs/debt.md](docs/debt.md).

## License

MIT, see [LICENSE](LICENSE).
