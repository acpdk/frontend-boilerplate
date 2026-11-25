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
| `pnpm check-zone` | Fails unless the backend origin shares a Cloudflare zone with the app domain |

## Adding a screen

1. Add a query or mutation in the feature's `queries.ts`, using the typed `api` client.
2. Add the component in `src/features/<feature>/` (core) or `src/app/features/<feature>/` (product).
3. Add a route file. Pages behind sign-in go under `src/routes/_authenticated/`, product pages in an `(app)` folder.
4. Add messages to every locale file. A missing translation is a type error.
5. Product navigation lives in `src/app/product.ts`.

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

GitHub environments `staging` and `production` need `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit, Zone: Read) and `CLOUDFLARE_ACCOUNT_ID`. Pushes to `main` deploy to staging; tags `v*` deploy to production. Roll back with `pnpm wrangler rollback --env production`.

## Security notes

- Dependencies are adopted only after 14 days (60 for major versions), enforced by `pnpm-workspace.yaml` and Renovate. Install scripts run only for `esbuild` and `workerd`.
- The CSP allows one inline style by hash: the stylesheet React Aria injects for press handling. If an upgrade changes it, the browser reports a CSP violation; recompute the hash from that report.
- Tokens from email links and OIDC callbacks must be removed from the URL as soon as they are read.
