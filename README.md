# Frontend Boilerplate

React single-page application for [`backend-boilerplate`](https://github.com/acpdk/backend-boilerplate), served by a Cloudflare Worker with static assets. The Worker also proxies `/api/*` to the backend, so the browser talks to one origin and the session cookie never leaves it. Design and roadmap: [PLAN.md](PLAN.md).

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

### End-to-end tests

Start the backend with `IDENTITY_TURNSTILE_SECRET=1x0000000000000000000000000000000AA` (Cloudflare's always-passing test secret), `BILLING_PLANS_FILE=e2e/plans.toml`, `PADDLE_WEBHOOK_SECRET=pdl_ntfset_e2e` and its JSON log written to a file, then:

```sh
VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA VITE_PADDLE_CLIENT_TOKEN=test_e2e pnpm build && pnpm preview
E2E_MAIL_LOG=/path/to/backend.log pnpm e2e
```

Running against the production build also checks the CSP: any violation fails the test. Restart the backend between runs: its sign-up and reset limit (10 per hour per IP) lives in memory. The Turnstile test pushes that limit on purpose, which is why it sits in `turnstile.spec.ts` and runs last. `.env.development` holds the Turnstile test site key for `pnpm dev`.

## Adding a screen

1. Add a query or mutation in the feature's `queries.ts`, using the typed `api` client.
2. Add the component in `src/features/<feature>/` (core) or `src/app/features/<feature>/` (product).
3. Add a route file. Product pages go under `src/routes/_authenticated/o/$orgId/(app)/`, so they get the session guard and the active organization (`useOrg()` returns it with `can(permission)`).
4. Add messages to every locale file. A missing translation is a type error.
5. Product navigation, plan feature labels and the privacy policy version live in `src/app/product.ts`.
6. Gate paid features with `<RequireFeature feature="...">` and optional tracking with `useConsent("product_analytics")`.

## Upgrading the backend contract

```sh
cp ../backend-boilerplate/openapi.json .
pnpm api
pnpm check
```

Update `openapi.lock` with the backend commit and `sha256sum openapi.json`. Fix every type error before merging. Types the backend does not publish yet live in `src/core/api/pending.ts`; delete each one once the backend documents it.

## Deployment

One-time setup in Cloudflare:

1. The app domain (`app.example.com`) and the backend origin (`origin.example.com`) are in the same zone. `CF-Connecting-IP` only reaches the backend for same-zone requests.
2. Create an Access service token and allow it in the Access policy of the origin hostname.
3. Store it as Worker secrets for each environment:

   ```sh
   pnpm wrangler secret put CF_ACCESS_CLIENT_ID --env production
   pnpm wrangler secret put CF_ACCESS_CLIENT_SECRET --env production
   ```

4. Set the hostnames in `wrangler.json` and `APP_PUBLIC_ORIGIN` on the backend to the same origin.

GitHub environments `staging` and `production` need the secrets `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit, Zone: Read) and `CLOUDFLARE_ACCOUNT_ID`, and the variables `TURNSTILE_SITE_KEY`, `PADDLE_CLIENT_TOKEN` and `PADDLE_ENVIRONMENT` (`sandbox` or `production`). Approve the app domain in Paddle (Checkout settings) so the overlay can load. Pushes to `main` deploy to staging; tags `v*` deploy to production. Roll back with `pnpm wrangler rollback --env production`.

## Security notes

- Dependencies are adopted only after 14 days (60 for major versions), enforced by `pnpm-workspace.yaml` and Renovate. Install scripts run only for `esbuild` and `workerd`.
- The CSP keeps scripts strict and allows inline styles, which Paddle.js and React Aria need. `PLAN.md` §8.1 lists why each third-party host is there.
- Tokens from email links and OIDC callbacks are removed from the URL in `main.tsx` before anything else runs.
- Trusted Types (`src/core/security/trusted-types.ts`): only the Turnstile and Paddle script URLs are allowed, and HTML only when it contains no `<`. Add new third-party scripts there and to the CSP, then load them under the production build: any violation fails the end-to-end tests.
- Step-up and Turnstile challenges are retried by the API client (`src/core/api/client.ts`), so screens never handle them.
