# Frontend Boilerplate — Implementation Plan

Web frontend foundation for subscription SaaS products built on [`backend-boilerplate`](https://github.com/acpdk/backend-boilerplate). Static SPA on Cloudflare Workers with static assets, with a Worker that proxies `/api/*` to the backend through Cloudflare Tunnel, so the browser only ever talks to one origin.

Status: design proposal. Research pass: 2026-11-25, against backend commit `1e1c157`.

---

## 1. Goals

| Goal | Definition of done |
|---|---|
| Reusable base | A new product adds screens under `src/app/` without editing core code |
| Upgradable | Core updates arrive via `git merge upstream`; API contract changes surface as TypeScript errors |
| Covers the backend | Every user-facing backend flow has a screen: auth, MFA, passkeys, OIDC, orgs, RBAC, invitations, API keys, billing, privacy, audit |
| Secure by default | Strict CSP, no tokens in JS, no third-party scripts beyond Paddle and Turnstile, fail-closed proxy |
| Privacy compliant | GPC forwarded, consent UI backed by `/privacy/consents`, no analytics without consent |
| Fast | Initial JS ≤ 150 KB gzip, LCP < 1.5 s on 4G for the sign-in page, API proxy overhead < 5 ms at the edge |
| Minimal | Smallest dependency set that meets the goals above |

Non-goals: SSR, a custom design system, GraphQL, client-side state libraries beyond the query cache, an admin UI for the platform `superadmin`.

---

## 2. What the backend dictates

Findings from reading `backend-boilerplate` that constrain the frontend:

| Backend fact | Source | Frontend consequence |
|---|---|---|
| All routes under `/api/v1`, OpenAPI 3.1 committed as `openapi.json` | `crates/kernel/src/http.rs`, README | Typed client generated with `openapi-typescript` (CI already pins `7.13.0`) |
| Auth is the `__Host-session` cookie (`Secure; HttpOnly; SameSite=Lax; Path=/`), no JWT | `modules/identity/src/cookies.rs` | Frontend never sees a token. Same origin is mandatory: `__Host-` cookies cannot be set cross-site |
| CSRF guard: unsafe methods with cookies need `Sec-Fetch-Site: same-origin` or `Origin == APP_PUBLIC_ORIGIN` | `http.rs::is_cross_site_with_cookies` | Proxy must forward `Origin` and `Sec-Fetch-*` unchanged. `APP_PUBLIC_ORIGIN` must equal the Worker custom domain |
| Client IP read from `CF-Connecting-IP` only | `http.rs::ClientIp` | Rate limits, lockouts and "new network" alerts depend on it. Proxy target must be in the **same Cloudflare zone** (same-zone Worker subrequests keep the visitor IP; cross-zone ones get a Worker IP) |
| `origin.example.com` tunnel ingress has `access.required: true` | `deploy/cloudflared/config.yaml` | Proxy adds `CF-Access-Client-Id` / `CF-Access-Client-Secret` (Access service token) from Worker secrets |
| WebAuthn RP id = host of `APP_PUBLIC_ORIGIN` | `modules/identity/src/service.rs` | Passkeys only work on the production/staging host, never on `*.pages.dev` previews |
| Email links: `/verify-email`, `/reset-password`, `/magic-link`, `/accept-invitation`, token in `#token=` | `identity/service.rs`, `tenancy/invitations.rs` | Those routes are fixed. Read the fragment, then `history.replaceState` to clear it |
| OIDC redirect URI `{origin}/auth/callback/{provider}` | `identity/oidc.rs` | Callback route reads `code`/`state` from the query and posts to `/auth/oidc/{provider}/finish` |
| Privacy notices link to `/settings/privacy` | `privacy/lib.rs` | Fixed route |
| Errors are RFC 9457 with stable `type` URIs | `kernel/src/error.rs` | One central problem handler (§5.4) |
| Turnstile adaptive, via `x-turnstile-token` header | README | Widget loaded lazily, only after `challenge-required` |
| Paddle.js checkout with `customData` from `GET /orgs/{id}/billing` | `billing/routes.rs` | Pass `checkout.custom_data` unchanged; never build it client-side |
| Locales `en`, `es`; `PATCH /me` sets locale | PLAN phase 3 | Same two locales at launch, kept in sync with the account |
| `Sec-GPC: 1` honored server-side | `http.rs::Gpc` | Proxy forwards it; UI shows GPC state on the consent screen |
| API responses send `Cache-Control: no-store` and `CSP: default-src 'none'` | `http.rs::router` | Proxy must not cache `/api/*`; page CSP lives in `_headers`, not in the API |

### 2.1 Gaps to close in the backend

These were found during analysis. They go to the backend as small PRs, not workarounds in the frontend:

1. **Untyped success bodies.** 45 of 70 operations declare `200` without a schema (for example `login`, `verify-email`, `oidc start`, passkey ceremonies return ad-hoc `json!`). Add `utoipa` response bodies so the generated client is typed end to end. Until then, `src/core/api/manual.ts` holds hand-written types, each with a `TODO(backend)` tag and removed when the schema lands.
2. **`Overview.checkout` is `{}`.** Give it a schema (`custom_data`, `customer_id`).
3. **Aggregated `/me`.** PLAN §9.5 promises user, org, role and entitlements in one call. Today `Me` holds only user fields, so the shell needs `/me` + `/orgs` + `/orgs/{id}/billing`. The frontend ships with three parallel queries and switches to one when the endpoint exists.
4. **SSE `/api/v1/events`.** Promised in PLAN §9.5, not implemented. The frontend polls billing after checkout (§6.5) until it lands.
5. **Proxy shared secret.** PLAN §8.3 mentions a shared header secret in addition to the Access service token; only the Access token is enforced (at the tunnel). That is enough. Update the backend PLAN so the two documents agree.
6. **Staging origin.** Needed for preview deploys (§7.3): a second `APP_PUBLIC_ORIGIN` deployment, for example `staging.example.com`.
7. **Webhook ingress.** `deploy/cloudflared/config.yaml` has no hostname for Paddle and Resend: `origin.` requires Access and providers cannot pass it. Add `hooks.example.com` routed only to `/api/v1/webhooks/*` (WAF rule or a path-restricted ingress), since the frontend proxy refuses webhooks (§6).

---

## 3. Technology stack

Versions are pinned at scaffold time and locked in `pnpm-lock.yaml`. Only releases older than two weeks are adopted, the same rule the backend uses.

| Concern | Choice | Why |
|---|---|---|
| Language | TypeScript, `strict` + `noUncheckedIndexedAccess` | Contract errors at compile time |
| Build | Vite + `@cloudflare/vite-plugin` | Static output plus the Worker in one build; `vite dev` runs the Worker in workerd, so local dev matches production |
| UI | React 19, client-only (no Server Components, no Next.js) | See §3.2 |
| Routing | TanStack Router (file based) | Type-safe params and search, route loaders, code splitting per route |
| Server state | TanStack Query | Cache, retries, invalidation; no Redux/Zustand |
| API client | `openapi-typescript` + `openapi-fetch` | Types from `openapi.json`, about 6 KB runtime, no codegen of functions |
| Forms | Native forms + `valibot` schemas | Small bundle; server stays the source of truth for validation |
| Styling | Tailwind CSS v4 | No runtime, design tokens as CSS variables, dark mode |
| Accessible primitives | React Aria Components | Dialogs, menus, comboboxes with WCAG 2.2 behavior |
| i18n | Paraglide JS | Compiled messages, tree-shaken per locale, typed keys (a missing key is a compile error, like the backend's email catalogs) |
| Passkeys | Native `PublicKeyCredential.parseCreationOptionsFromJSON` / `parseRequestOptionsFromJSON`, `@simplewebauthn/browser` as fallback | Unwraps `webauthn-rs` `{ publicKey }` options |
| Billing | `@paddle/paddle-js` | Official loader for Paddle.js v2 |
| Bot challenge | Cloudflare Turnstile (explicit render) | Required by backend `challenge-required` |
| Edge proxy | Worker (`src/edge/worker.ts`) with static assets | Same origin, Access service token, no CORS |
| Unit/component tests | Vitest + Testing Library + MSW | MSW handlers typed from `openapi.json` |
| E2E | Playwright against the real backend in Docker Compose | Proves cookies, CSRF, passkeys (virtual authenticator) and RLS behavior |
| Accessibility | `axe-core` in Playwright | WCAG 2.2 AA gate |
| Lint/format | Biome | One tool, fast |
| Package manager | pnpm with `minimumReleaseAge` | Supply-chain delay matching the backend policy |
| Runtime for tooling | Node.js active LTS, pinned in `.nvmrc` and `engines` | No "current" releases in CI or builds |
| Dependency updates | Renovate with a 14-day minimum release age, grouped weekly PRs | Updates arrive reviewed and delayed, never automatically merged for runtime dependencies |
| Error reporting | CSP `report-to` + a small `/api/v1/client-errors` endpoint in the backend (no third-party SDK) | Stability visibility without sending personal data to another processor |

Selection rule: only libraries with a stable major (≥ 1.0), active maintenance and a release older than two weeks. Each new runtime dependency needs a justification in the PR, as in the backend. Paraglide JS is the youngest choice here; if its maturity is a concern, Lingui is the drop-in alternative with the same compile-time model.

### 3.1 Hosting: Workers with static assets

Decision: **Workers with static assets**, not Pages. Pages is not being shut down, but Cloudflare steers new projects to Workers and ships new features there, so Workers is the stable choice for a multi-year base. Everything this plan needs is available today:

| Need | Workers feature |
|---|---|
| SPA fallback | `assets.not_found_handling: "single-page-application"` |
| Code only on the API | `assets.run_worker_first: ["/api/*"]`; every other path is served from assets without invoking the Worker (free, no CPU) |
| Security headers | `_headers` file in the assets directory |
| Secrets | `wrangler secret put` |
| Previews | `wrangler versions upload` gives a preview URL per version without touching production |
| Rollback | `wrangler rollback` / gradual deployments between versions |
| Runtime pinning | `compatibility_date` fixed in `wrangler.jsonc`, bumped deliberately |

Pitfall to test: a path missing from `run_worker_first` falls back to `index.html` instead of reaching the Worker. Only `/api/*` needs the Worker, and an E2E test asserts that an unknown `/api/v1/...` path returns problem JSON from the backend, not `index.html`.

### 3.2 Why React

Weighed against Vue, Svelte 5 and SolidJS for stability, security and a multi-year life:

| Criterion | React | Vue | Svelte | Solid |
|---|---|---|---|---|
| Maturity and governance | Highest; largest user base | High | Medium | Low (meta-framework still moving) |
| Libraries this plan needs (Paddle, WebAuthn, React Aria, TanStack) | All first-class | Most | Fewer | Fewest |
| Hiring and long-term maintenance | Largest pool by far | Good | Small | Very small |
| Performance | Good enough for an authenticated SPA within the 150 KB budget | Good | Best | Best |

Decision: **React 19 as a pure client-side SPA**. The serious React vulnerabilities of recent years (the 2025 Server Components remote code execution) live in server rendering, which this design does not run: the Worker only proxies, and no React code executes on the server. This keeps React's ecosystem and removes its largest attack surface. Vue is the fallback if the team prefers it; the architecture (§4) does not depend on the framework except in `src/core/ui` and routes.

---

### 3.3 Astro

Astro (owned by Cloudflare since January 2026, still MIT and multi-host; Astro 6 runs its dev server on workerd and has built-in CSP) was evaluated as the base framework.

| Option | Verdict |
|---|---|
| Astro SSR on Workers for the whole app | Rejected. It puts server code and the session cookie at the edge, adds a second hop (Worker → backend) to every page, and enlarges the attack surface the client-only design avoids |
| Astro static + React islands for the app | Rejected. The app is one stateful screen tree (session, active org, query cache, step-up retry, Paddle). Islands on separate pages lose that state on every navigation; the workaround is a single `client:only` island, which is a SPA with an extra layer |
| Astro for public pages (landing, pricing, legal, blog, docs) | **Recommended when a product needs them.** Static output, near-zero JS, good SEO, React components reusable |

Decision: the boilerplate core stays a Vite + React SPA. A product that needs public content adds an optional `site/` Astro project (static output), deployed as its own Worker on `www.example.com`, or merged into the same assets directory with app routes kept by `run_worker_first`. The backend-fixed routes (`/verify-email`, `/auth/callback/*`, …) always belong to the SPA.

## 4. Architecture

### 4.1 Request flow

```
Browser ──HTTPS──▶ app.example.com (Cloudflare Worker + static assets)
                     ├─ /*        static assets from the edge (SPA fallback to index.html)
                     └─ /api/*    Worker proxy (run_worker_first)
                                    │ + CF-Access-Client-Id/Secret
                                    │ forwards Cookie, Origin, Sec-Fetch-*, Sec-GPC,
                                    │ Accept-Language, Content-Type, Idempotency-Key, x-turnstile-token
                                    ▼
                           origin.example.com (same zone, Access-protected)
                                    ▼ Cloudflare Tunnel
                                  app:8080 (Axum)
```

### 4.2 Repository layout

```
.
├── PLAN.md
├── package.json, pnpm-lock.yaml, tsconfig.json, biome.json, vite.config.ts
├── wrangler.jsonc               assets dir, SPA fallback, run_worker_first, compatibility_date
├── openapi.json                 pinned copy of the backend contract (see §8.2)
├── public/
│   ├── _headers                 CSP, security headers, cache rules for assets
│   └── .well-known/security.txt
├── src/
│   ├── edge/                    worker.ts + proxy (runs on Cloudflare, no DOM)
│   ├── core/                    upstream-owned
│   │   ├── api/                 generated types, client, problem handling, manual.ts
│   │   ├── auth/                session query, guards, MFA, step-up, passkeys, OIDC
│   │   ├── org/                 active org context, permission checks, switcher
│   │   ├── billing/             Paddle loader, entitlements, upgrade dialog
│   │   ├── privacy/             consent banner, GPC, exports, erasure
│   │   ├── i18n/                Paraglide messages (en, es), locale sync
│   │   ├── ui/                  components on React Aria + Tailwind tokens
│   │   └── routes/              auth, settings, org admin screens
│   ├── app/                     product code. Upstream never touches it
│   │   ├── routes/              product screens, merged into the route tree
│   │   ├── nav.ts               product navigation entries
│   │   └── theme.css            brand tokens
│   └── main.tsx
├── e2e/                         Playwright specs + compose override for the backend
└── .github/workflows/
```

### 4.3 Extension contract

Like the backend `Module` trait, the product side has one small, typed entry point in `src/app/index.ts`:

```ts
export const product: Product = {
  name: "Example",
  nav: [{ to: "/notes", label: m.nav_notes, permission: "notes.read" }],
  routes: notesRoutes,
  features: { requires: ["exports"] },
};
```

`core` reads it to build navigation, the route tree and the plan gates. Every field except `name` is optional.

### 4.4 Upgrade model

- This repository is the `upstream` remote of product repositories, as with the backend.
- Product code lives only in `src/app/`, `public/brand/` and `src/app/i18n/`. Upstream never edits those paths.
- `openapi.json` is pinned to a backend tag. Upgrading the backend means replacing the file, running `pnpm api:gen`, and fixing the type errors.
- `CHANGELOG.md` lists breaking changes to `core` exports with a migration note.

---

## 5. Core features

### 5.1 Session and shell

- `GET /api/v1/me` is the session probe. `401 /problems/unauthenticated` → redirect to `/sign-in?next=...` (only same-origin relative `next` values are accepted).
- The active organization is chosen from `GET /orgs`; the personal org is the default. The id is kept in the URL (`/o/{orgId}/...`), so links can be shared and tabs stay independent.
- Permissions come from the member's role. The UI hides actions the role lacks, while the backend stays the authority (`403` still handled).
- Logout: `POST /auth/logout`, then `queryClient.clear()` and a `BroadcastChannel` message so other tabs sign out too.

### 5.2 Authentication screens

| Route | Backend calls | Notes |
|---|---|---|
| `/sign-in` | `GET /auth/providers`, `POST /auth/login`, passkey `login/{start,finish}`, `POST /auth/magic-link` | Passkey first (conditional UI with `mediation: "conditional"`), then password, magic link, OIDC buttons |
| `/sign-up` | `POST /auth/signup` | Locale sent from the UI language. Password rules shown from NIST: ≥ 15 chars, no composition rules |
| `/verify-email` | `POST /auth/verify-email` | If `password_required: true`, ask for a new password (cross-browser confirmation) |
| `/magic-link` | `POST /auth/magic-link/verify` | Works only in the browser that requested it (`__Host-magic`); show a clear message otherwise |
| `/forgot-password`, `/reset-password` | `POST /auth/password/{forgot,reset}` | Uniform success message (no enumeration) |
| `/auth/callback/:provider` | `POST /auth/oidc/{provider}/finish` | `code`, `state` from the query; strip them from the URL right away |
| `/mfa` | `POST /auth/mfa/totp`, `/auth/mfa/recovery`, passkey as second factor | Reached when a login answers `mfa_required: true` or any call returns `mfa-required` |
| `/accept-invitation` | `POST /invitations/accept` | Sign-in or sign-up first if needed, keeping the token in `sessionStorage` only until accepted |

### 5.3 Settings

- **Profile:** name, locale (`PATCH /me`).
- **Security:** change password, TOTP setup with QR + confirm, recovery codes (shown once, with download), passkeys list/add/remove, linked OIDC accounts, active sessions with revoke one/others, security log (`/me/security-log`).
- **Privacy** (`/settings/privacy`): consents per purpose with GPC state, data export requests and downloads, erasure schedule/cancel with the 14-day grace period shown.

### 5.4 Problem handling

One `ProblemError` class built from `application/problem+json`, and a central handler in the query client:

| Problem type | Behavior |
|---|---|
| `/problems/unauthenticated` | Clear cache, go to `/sign-in?next=` |
| `/problems/mfa-required` | Go to `/mfa`, then resume |
| `/problems/step-up-required` | Re-authentication dialog (`POST /auth/reauthenticate` with password, passkey or TOTP), then **retry the original request once** |
| `/problems/challenge-required` | Lazy-load Turnstile, render the widget, retry once with `x-turnstile-token` |
| `/problems/device-bound-required` | Explain that an admin must sign in with a hardware security key |
| `/problems/upgrade-required` | Upgrade dialog with plans from `GET /billing/plans` |
| `/problems/rate-limited`, `/problems/unavailable` | Respect `Retry-After`; queries back off automatically, mutations show a toast |
| `/problems/invalid-request`, `/problems/conflict` | Show `detail` next to the form |
| anything else | Generic error with the `x-request-id` for support |

Mutations that create resources send an `Idempotency-Key` (UUID per submit), so a retry after step-up or a challenge never duplicates the effect.

### 5.5 Organization admin (`/o/{orgId}/settings/...`)

General (name, MFA and device-bound requirements), members (role change, remove), roles (custom roles from the permission list), invitations, API keys (secret shown once, copy button, expiry), billing, audit log (cursor pagination), data export (EU Data Act), ownership transfer and deletion (step-up protected, typed confirmation).

### 5.6 Billing

1. `GET /orgs/{id}/billing` → entitlements, subscriptions, `checkout.custom_data`, `checkout.customer_id`.
2. Paddle.js is loaded only on the billing screen, with `PADDLE_CLIENT_TOKEN` and `PADDLE_ENVIRONMENT` from build-time env.
3. `Paddle.Checkout.open({ items, customData: checkout.custom_data, customer: { id } })`. `customData` is passed unchanged: it carries the `checkout_token` that binds the subscription to the org.
4. On `checkout.completed`, poll `GET /orgs/{id}/billing` (1 s, 2 s, 4 s… up to 30 s) until the webhook has been applied. Replace with SSE once the backend has it.
5. "Manage subscription" calls `POST /orgs/{id}/billing/portal` and opens the returned URL.
6. `useEntitlement("exports")` and `<RequireFeature>` gate product UI. The backend `402` stays the authority.

### 5.7 Internationalization

- `en` and `es` at launch, matching the backend email catalogs.
- Signed out: `navigator.languages`. Signed in: `me.locale`, and changing the UI language updates the account.
- Dates and numbers through `Intl`, with no date library.

### 5.8 Privacy in the client

- No analytics, tracking pixels or third-party fonts by default. Self-hosted fonts.
- A product that adds analytics must gate it on a consent purpose from `/privacy/consents`; `core/privacy` exposes `useConsent("analytics")`.
- `navigator.globalPrivacyControl` is shown on the consent screen; the header itself is sent by the browser and forwarded by the proxy.
- `localStorage` holds only UI preferences (theme, sidebar). Nothing personal.

---

## 6. Edge proxy (`src/edge/proxy.ts`)

Rules, all fail-closed:

1. Only `/api/*` reaches the Worker (`run_worker_first`); static assets never invoke it.
2. Target URL: `ORIGIN_URL` (for example `https://origin.example.com`) + original path and query. The host is fixed by config and never taken from the request (no SSRF).
3. Request headers: copy an **allowlist** (`cookie`, `content-type`, `accept`, `accept-language`, `origin`, `sec-fetch-site`, `sec-fetch-mode`, `sec-fetch-dest`, `sec-gpc`, `idempotency-key`, `if-none-match`, `x-turnstile-token`, `user-agent`). `authorization` is **dropped**: API-key clients use `api.example.com`, never the browser origin. Drop any incoming `cf-access-*`. Add `CF-Access-Client-Id` and `CF-Access-Client-Secret` from Worker secrets.
4. Leave `CF-Connecting-IP` alone: the origin is in the same zone, so Cloudflare sets it to the visitor IP. A deploy check (§8.3) fails if the origin host is not in the zone of the Worker custom domain.
5. Response: stream the body; pass `set-cookie` (all values), `content-type`, `cache-control`, `retry-after`, `etag`, `x-request-id`, `ratelimit*`. No caching at the edge.
6. Webhooks (`/api/v1/webhooks/*`) are **not** proxied from the browser origin: Paddle and Resend should target a dedicated hostname. The proxy answers `404` for them, so a misconfigured provider fails loudly.
7. Errors reaching the origin become a `502` RFC 9457 problem (`/problems/unavailable`) so the client handler stays uniform.
8. Body size capped at the backend limit (1 MiB) before forwarding.

Unit tests run the proxy with `@cloudflare/vitest-pool-workers` (workerd), with assertions on header filtering and secrets.

---

## 7. Security

### 7.1 Headers (`public/_headers`)

```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self' https://cdn.paddle.com https://challenges.cloudflare.com; frame-src https://*.paddle.com https://challenges.cloudflare.com; connect-src 'self' https://*.paddle.com; img-src 'self' data:; style-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; require-trusted-types-for 'script'; upgrade-insecure-requests
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(self "https://*.paddle.com"), publickey-credentials-get=(self), publickey-credentials-create=(self)
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  Reporting-Endpoints: csp="/api/v1/client-errors"
  (CSP above also carries `report-to csp`)
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/index.html
  Cache-Control: no-cache
```

The exact Paddle hosts (including sandbox) are confirmed during phase 4 and covered by an E2E test that fails on CSP violations. HSTS with preload is set at Cloudflare, as in the backend plan.

### 7.2 Client rules

- No `dangerouslySetInnerHTML`; Trusted Types policy rejects it at runtime.
- MSW and mock data are excluded from production builds by a build-time flag, and CI fails if the production bundle contains `msw`.
- Paddle.js and Turnstile cannot use Subresource Integrity (vendor-updated scripts); they load only on the screens that need them, never on sign-in or settings.
- Tokens from URL fragments and OIDC query parameters are removed with `history.replaceState` before any other code runs, so they never reach analytics, `Referer` or history.
- Recovery codes and API key secrets live only in component state and are never cached by the query client.
- `next` redirects accept relative same-origin paths only.
- Dependencies: pnpm `minimumReleaseAge`, `pnpm audit` in CI, lockfile committed, `--frozen-lockfile`, no install scripts except an allowlist (`onlyBuiltDependencies`).
- GitHub Actions pinned by SHA, minimal `permissions`, linted with `zizmor`, same as the backend.

### 7.3 Environments and previews

Cookies (`__Host-`), the CSRF origin check and WebAuthn RP id are all tied to `APP_PUBLIC_ORIGIN`. Therefore:

| Environment | Frontend host | Backend | What works |
|---|---|---|---|
| Local | `http://localhost:5173` (Vite proxy) | Docker, `APP_PUBLIC_ORIGIN=http://localhost:5173` | Everything; `localhost` counts as a secure context, so `Secure` cookies and passkeys work in Chromium and Firefox |
| Preview (`*.pages.dev`) | per-branch | none: MSW mocks built from `openapi.json` | UI review only, with a visible "mock data" banner |
| Staging | `staging.example.com` | backend with `APP_PUBLIC_ORIGIN=https://staging.example.com`, Paddle sandbox | Full flows |
| Production | `app.example.com` | production backend | Full flows |

Preview deploys are protected with Cloudflare Access so unreleased UI is not public.

---

## 8. Build, CI and deploy

### 8.1 Scripts

| Script | Does |
|---|---|
| `pnpm dev` | Vite with `/api` → `http://localhost:8080` (Origin preserved) |
| `pnpm preview` | `vite preview` of the production build with the Worker in workerd |
| `pnpm api:gen` | `openapi-typescript openapi.json -o src/core/api/schema.d.ts` |
| `pnpm check` | Biome, `tsc --noEmit`, Vitest |
| `pnpm e2e` | Playwright against `e2e/compose.yaml` (backend image + Postgres) |
| `pnpm build` | Vite build + bundle size budget |

### 8.2 Contract pipeline

- `openapi.json` is copied from a backend release tag, with the tag recorded in `openapi.lock` (tag + SHA-256).
- CI regenerates `schema.d.ts` and fails if it differs from the committed file, then type-checks. A breaking backend change shows up as a failing PR in this repo.
- Optional nightly job: fetch `main` of the backend, regenerate, and open an issue when types break.

### 8.3 CI gates

| Gate | Tool | When |
|---|---|---|
| Lint, format, types | Biome, `tsc` | PR |
| Unit, component, proxy | Vitest (jsdom + workerd pool) | PR |
| Contract | `api:gen` diff | PR |
| E2E + accessibility | Playwright + axe; virtual WebAuthn authenticator; Paddle mocked | PR |
| Bundle budget | `size-limit` (≤ 150 KB gzip initial) | PR |
| Supply chain | `pnpm audit`, `zizmor` | PR + nightly |
| Lighthouse | `lhci` on the sign-in page, performance ≥ 95 | PR |
| Zone check | script asserting `ORIGIN_URL` host shares the zone of the custom domain | deploy |

### 8.4 Deploy

- **Deploy from CI** with `wrangler deploy` (not Workers Builds / Git integration), so only builds that passed every gate reach Cloudflare and the API token stays in GitHub environments.
- Branch `main` → production; tags or a `staging` branch → staging project; PRs → `wrangler versions upload` preview URL with mocks.
- Worker secrets: `ORIGIN_URL`, `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET`. Public build vars: `VITE_PADDLE_CLIENT_TOKEN`, `VITE_PADDLE_ENVIRONMENT`, `VITE_TURNSTILE_SITE_KEY`, `VITE_PRODUCT_NAME`.
- Rollback: `wrangler rollback` to the previous version; the backend contract is versioned so an older frontend keeps working within `/api/v1`.

### 8.5 Cloudflare setup checklist

1. Worker with custom domain `app.example.com` (same zone as `origin.example.com`).
2. Access service token for the proxy, added to the `origin.example.com` Access application policy.
3. Backend `APP_PUBLIC_ORIGIN=https://app.example.com`.
4. Paddle and Resend webhooks pointed at a webhook hostname routed by the tunnel (not through the frontend Worker).
5. Google OAuth redirect URI `https://app.example.com/auth/callback/google`.
6. Turnstile widget for `app.example.com` (and staging).
7. WAF and rate limiting rules on `app.example.com/api/*`, as the backend plan expects at the edge.

---

## 9. Performance

- Route-level code splitting; Paddle.js and Turnstile load only when needed.
- `/me` and `/orgs` start in parallel from `main.tsx`, before React renders.
- `<link rel="modulepreload">` for the sign-in chunk; fonts self-hosted, `font-display: swap`, subsetted.
- Query defaults: `staleTime` 30 s for lists, `refetchOnWindowFocus` for session and billing only.
- Keyset pagination with `next_cursor` everywhere (the backend forbids `OFFSET`).
- No proxy caching: authenticated API responses are `no-store` by design.

---

## 10. Accessibility and UX

- WCAG 2.2 AA: focus management on route change, visible focus, `aria-live` for form errors, reduced-motion support.
- Every screen is usable with keyboard only; Playwright runs axe on every route.
- Light and dark theme from tokens; product brand in `src/app/theme.css`.

---

## 11. Delivery phases

Each phase ends with green CI and a tagged release.

### Phase 1 — Foundation
- Vite + React + TS strict, Biome, Tailwind tokens, React Aria base components
- TanStack Router + Query, problem handling, `openapi-fetch` client, `api:gen`, `manual.ts`
- Worker proxy + `wrangler.jsonc` + `_headers`, workerd tests
- Local dev against the backend in Docker; CI with all PR gates; Direct Upload deploy

Exit: on staging, `GET /api/v1/me` through the Worker proxy returns `401` problem JSON, and the backend logs show the visitor IP.

### Phase 2 — Authentication
- Sign-up, verify email, sign-in (password, magic link), forgot/reset, logout across tabs
- MFA (TOTP, recovery codes), step-up dialog with automatic retry, Turnstile challenge
- Passkeys (registration, sign-in, conditional UI), OIDC start/callback/link/unlink
- Sessions and security log screens; i18n en/es with locale sync

Exit: Playwright covers signup → verify → login → TOTP → passkey login → revoke session, against the real backend.

### Phase 3 — Organizations
- Org switcher, `/o/{orgId}` routing, permission-aware UI
- Members, roles, invitations (accept flow included), API keys, audit log, transfer, delete

Exit: E2E proves a member without `members.invite` sees no invite action and gets `403` if forced.

### Phase 4 — Billing
- Plans page, Paddle checkout with `custom_data`, post-checkout polling, portal, entitlement gates, upgrade dialog

Exit: sandbox checkout on staging grants a feature that unlocks a gated screen without reload.

### Phase 5 — Privacy
- Consent screen with GPC, user and org exports, erasure with grace period, consent-gated analytics hook

Exit: GPC set in the browser shows as withdrawn consent; export downloads and erasure cancel work end to end.

### Phase 6 — Developer experience and hardening
- `src/app/` example product module (notes, mirroring backend `modules/_template`)
- Guides in `docs/`: add a screen, upgrade from upstream, deploy, Cloudflare setup
- Lighthouse and bundle budgets enforced, CSP violation test

Exit: a new screen calling a new backend module is added in under 30 minutes using only the guide.

---

## 12. Decisions

| Topic | Decision |
|---|---|
| Rendering | Static SPA; no SSR (every screen is authenticated or trivially static) |
| Hosting | Cloudflare Workers with static assets; Worker runs only on `/api/*` |
| Framework | React 19, client-only SPA, no Server Components |
| Public pages | Optional static Astro site, separate from the app |
| API origin | Same origin `/api`, proxied to `origin.example.com` in the same zone |
| Auth | Backend cookie only; frontend holds no credentials |
| Contract | `openapi.json` pinned to a backend tag; types generated and diffed in CI |
| Previews | Mock-backed; full flows only on staging and production |
| Locales | `en`, `es` |

## 13. Open questions

1. Marketing site: optional Astro `site/` (§3.3). Confirm whether the first product needs it and on which host (`www.` recommended).
2. Which OIDC providers besides Google at launch?
3. Should staging exist from phase 1 (needed for the phase 1 exit criterion)?

## 14. References

- Backend: `README.md`, `PLAN.md`, `crates/kernel/src/http.rs`, `modules/identity/src/{cookies,service,oidc}.rs`, `deploy/cloudflared/config.yaml`, `openapi.json`
- Cloudflare HTTP request headers (CF-Connecting-IP on Worker subrequests) — https://developers.cloudflare.com/fundamentals/reference/http-request-headers/
- Workers vs Pages compatibility matrix — https://developers.cloudflare.com/workers/static-assets/compatibility-matrix
- Workers static assets routing — https://developers.cloudflare.com/workers/static-assets/routing/worker-script/
- Wrangler configuration — https://developers.cloudflare.com/workers/wrangler/configuration/
- Migrate from Pages to Workers — https://developers.cloudflare.com/workers/static-assets/migrate-from-pages/
- Paddle webhook signature verification — https://developer.paddle.com/webhooks/signature-verification
