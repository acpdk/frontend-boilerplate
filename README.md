# Frontend Boilerplate

React single-page application for [`backend-boilerplate`](https://github.com/acpdk/backend-boilerplate), served by a Cloudflare Worker with static assets. The Worker also proxies `/api/*` to the backend, so the browser talks to one origin and the session cookie never leaves it. Design and roadmap: [PLAN.md](PLAN.md).

It ships every user-facing flow of the backend: sign-up and sign-in (password, magic link, passkeys, OIDC), two-step verification, account security, organizations with roles, invitations, API keys and audit log, Paddle billing with feature gating, and privacy (consents with GPC, exports, account deletion). [docs/adding-a-screen.md](docs/adding-a-screen.md) walks through adding a screen for a new backend module.

## Layout

| Path | Purpose |
|---|---|
| `worker/` | Edge proxy for `/api/*`: header allowlists, Access service token, RFC 9457 errors |
| `src/core/` | API client, problems, query client, session, i18n, base UI |
| `src/features/` | Screens for each backend module |
| `src/routes/` | File routes. `_authenticated` guards everything below it |
| `src/app/`, `src/routes/**/(app)/` | Product code. Upstream never touches it |
| `openapi.json`, `openapi.lock` | Backend contract and the backend commit it comes from |
| `public/_headers` | CSP and security headers |
| `wrangler.json` | Worker, assets and environments (`staging`, `production`) |

## Development

Requirements: Node.js 26 (`.nvmrc`), pnpm 12, and the backend running on `http://localhost:8080` with `APP_PUBLIC_ORIGIN=http://localhost:5173`.

```sh
cp .dev.vars.example .dev.vars
pnpm install
pnpm dev
```

`pnpm dev` runs Vite with the Worker inside workerd, so `/api/*` goes through the same proxy as in production. `pnpm build && pnpm preview` serves the production build with the real `_headers`.

| Script | Does |
|---|---|
| `pnpm check` | Biome, TypeScript, Vitest |
| `pnpm api` | Regenerates `src/core/api/schema.d.ts` from `openapi.json` |
| `pnpm build` | Production build and the 150 KB initial JavaScript budget |
| `pnpm e2e` | Playwright end-to-end tests against a running frontend and backend |
| `pnpm check-zone` | Fails unless the backend origin shares a Cloudflare zone with the app domain |

## Guides

- [Adding a screen for a backend module](docs/adding-a-screen.md)
- [Upgrading from upstream](docs/upgrading.md)
- [Deployment and Cloudflare setup](docs/deployment.md)
- [Testing](docs/testing.md)

## Security notes

- Dependencies are adopted only after 14 days (60 for major versions), enforced by `pnpm-workspace.yaml` and Renovate. Install scripts run only for `esbuild` and `workerd`.
- The CSP keeps scripts strict and allows inline styles, which Paddle.js and React Aria need. `PLAN.md` §8.1 lists why each third-party host is there.
- Tokens from email links and OIDC callbacks are removed from the URL in `main.tsx` before anything else runs.
- Trusted Types (`src/core/security/trusted-types.ts`): only the Turnstile and Paddle script URLs are allowed, and HTML only when it contains no `<`. Add new third-party scripts there and to the CSP, then load them under the production build: any violation fails the end-to-end tests.
- Step-up and Turnstile challenges are retried by the API client (`src/core/api/client.ts`), so screens never handle them.
