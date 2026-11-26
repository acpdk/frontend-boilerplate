# Frontend Boilerplate — Implementation Plan

Web frontend foundation for subscription SaaS products built on [`backend-boilerplate`](https://github.com/acpdk/backend-boilerplate). A React single-page application served as static assets by a Cloudflare Worker, which also proxies `/api/*` to the backend through Cloudflare Tunnel. The browser talks to one origin only.

Status: design approved for implementation. Research pass: 2026-11-25, against backend commit `1e1c157`.

---

## 1. Goals

| Goal | Definition of done |
|---|---|
| Reusable base | A new product adds screens in `src/app/` and `(app)` route folders without editing core code |
| Upgradable | Core updates arrive via `git merge upstream`; backend contract changes surface as TypeScript errors |
| Complete | Every user-facing backend flow has a screen: sign-in methods, MFA, passkeys, organizations, roles, invitations, API keys, billing, privacy, audit |
| Secure by default | No credentials in JavaScript, strict CSP, fail-closed proxy, no third-party scripts outside billing and challenge screens |
| Privacy compliant | GPC forwarded, consent UI backed by the backend, no analytics or external fonts by default |
| Fast | Initial JS ≤ 150 KB gzip; sign-in LCP < 1.5 s on 4G; static assets never invoke the Worker |
| Minimal | Smallest dependency set and code surface that meets the goals above |

Non-goals: server-side rendering, React Server Components, a public marketing site (see §14), a custom component library, global client state stores, GraphQL.

---

## 2. Code Principles

These rules apply to every line in the repository. They mirror the backend.

1. English only: identifiers, UI message keys, docs, commit messages. User-facing text lives in message catalogs, never in components.
2. No comments in code. Names, types and small functions carry the meaning. Rationale lives in this plan and in commit messages.
3. Minimal code: no abstraction without two real uses or an external boundary (API, Paddle, Turnstile, WebAuthn). No wrappers around libraries that only rename them.
4. Generate instead of write: API types, the route tree and message functions are generated. Hand-written code covers only behavior.
5. Parse at the boundary: data enters through the typed API client, URL search schemas or form submission, and is trusted afterwards.
6. Fail closed: an unknown session state is signed out, an unknown permission is denied, an unknown proxy path is refused.
7. One way to do each thing: one API client, one error type, one way to fetch (`queryOptions`), one way to mutate (`useMutation`), one form pattern.
8. Server is the source of truth: the client keeps no copy of server data outside the query cache, and never decides authorization on its own.
9. Small files that read top-down. One exported component per file. No barrel `index.ts` files except the product entry point.
10. Strict tooling: TypeScript `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`; Biome recommended rules plus `noExplicitAny`, `noNonNullAssertion`, `noConsole`, `noDefaultExport` (except where a tool requires it); CI treats warnings as errors.

### 2.1 Naming

| Thing | Convention | Example |
|---|---|---|
| Component file and export | PascalCase | `PasskeyList.tsx` → `PasskeyList` |
| Other modules | kebab-case | `problem.ts`, `org-context.ts` |
| Query options | `<resource>Query` | `membersQuery(orgId)` |
| Mutations hooks | `use<Verb><Resource>` | `useRevokeSession()` |
| Message keys | `<feature>_<screen>_<text>` | `auth_signin_title` |
| Routes | URL segments in kebab-case | `/o/$orgId/settings/api-keys` |

---

## 3. What the Backend Dictates

| Backend fact | Frontend consequence |
|---|---|
| All routes under `/api/v1`; contract committed as `openapi.json` | Typed client generated with `openapi-typescript` |
| Session is the `__Host-session` cookie (`Secure; HttpOnly; SameSite=Lax`); no JWT | The frontend never holds a credential. Same origin is mandatory |
| CSRF guard: unsafe requests with cookies need `Sec-Fetch-Site: same-origin` or `Origin == APP_PUBLIC_ORIGIN` | The proxy forwards `Origin` and `Sec-Fetch-*` unchanged. `APP_PUBLIC_ORIGIN` equals the app domain |
| Client IP comes only from `CF-Connecting-IP` | The backend origin is in the **same Cloudflare zone** as the app, so Worker subrequests keep the visitor IP |
| `origin.example.com` requires Cloudflare Access | The proxy adds the Access service token from Worker secrets |
| WebAuthn RP id is the host of `APP_PUBLIC_ORIGIN` | Passkeys work only on the real app host, never on preview URLs |
| Email links: `/verify-email`, `/reset-password`, `/magic-link`, `/accept-invitation`, token in `#token=` | Fixed routes. The fragment is read once and removed from the URL |
| OIDC redirect URI `/auth/callback/{provider}` | Fixed route. `code` and `state` are read once and removed from the URL |
| Privacy emails link to `/settings/privacy` | Fixed route |
| Errors are RFC 9457 with stable `type` URIs | One problem handler (§7.3) |
| Turnstile is adaptive through `x-turnstile-token` | Widget loaded only after `challenge-required` |
| Paddle checkout uses `checkout.custom_data` from `GET /orgs/{id}/billing` | Passed unchanged to Paddle.js |
| Locales `en` and `es`; `PATCH /me` sets the locale | Same locales, kept in sync with the account |

### 3.1 Working with the backend as it is

The frontend conforms to the backend; it never requires a change to it and never modifies its repository. Every gap found in the backend is handled on this side:

| Backend behavior | How the frontend adapts |
|---|---|
| 45 operations declare no success body (login, verify-email, OIDC, passkey ceremonies, and others); `Overview.checkout` is `{}` | `src/core/api/pending.ts` parses those bodies at the boundary and fails closed on unexpected shapes |
| Five `operationId`s are shared by 17 operations | `pnpm api` assigns `<method> <path>` ids to a copy of the contract before generating types, so no operation's types overwrite another's |
| Passkey registration does not require a discoverable credential, but sign-in uses the discoverable flow | The registration request asks the authenticator for a discoverable credential (`residentKey: "required"`), which the backend accepts and its sign-in needs |
| OIDC `finish` answers `{ "linked": true }` when it links a provider (the current session stays) and `{ "mfa_required": … }` when it signs in | The callback page returns to the settings page after a link and continues the sign-in otherwise; the session guard still catches `mfa-required` |
| Confirming an email from another browser discards the sign-up password and answers `{ "login_required": true }` without a session | The confirmation page explains it and links to sign-in, where an email link or a password reset gets the user in |
| A running erasure answers `status: "in_progress"` and cannot be cancelled | The privacy page shows it as running and hides the cancel button |
| `GET /me` has no `has_password` | The password form asks for the current password as optional |
| No permission catalog endpoint | The role editor reads the full list from the built-in `owner` role |
| `GET /orgs/{id}/billing` needs `billing.read` | `RequireFeature` renders nothing for members who cannot read entitlements |
| `GET /me` returns user fields only; no SSE | The shell loads `/me` and `/orgs` in parallel; the billing page polls after checkout |
| Logs page with `before = last.at` | The client follows the backend cursor; entries sharing a timestamp at a page boundary can be skipped |
| Sign-up, reset and magic links share a per-IP limit; login, second-factor and mail limits are stored in PostgreSQL | End-to-end sign-ups go through the API with distinct `CF-Connecting-IP` values (trusted from loopback, the backend's `APP_TRUSTED_PROXIES` default); each full run starts on a fresh database |
| Webhooks and API keys reach the backend through the app host (`/api/v1/webhooks/*`, `Authorization: Bearer sk_...`) | The proxy forwards them with their signature headers |

---

## 4. Technology Stack

Exact versions are pinned at scaffold time and locked in `pnpm-lock.yaml`. A release is adopted only when it is at least 14 days old, and a new major version only when it is at least 60 days old. pnpm enforces the 14 days (`minimumReleaseAge`) and Renovate enforces both.

| Concern | Choice |
|---|---|
| Language | TypeScript 5.9, strict. TypeScript 7 (native compiler) is adopted once `openapi-typescript` supports it: TypeScript 7 has no JavaScript compiler API yet |
| UI | React 19, client-only |
| Build | Vite with `@cloudflare/vite-plugin` (the dev server runs the Worker in workerd) |
| Hosting | Cloudflare Workers with static assets |
| Routing | TanStack Router, file based, typed params and search |
| Server state | TanStack Query |
| API client | `openapi-typescript` (types) + `openapi-fetch` (runtime) |
| Styling | Tailwind CSS v4, design tokens as CSS variables |
| Accessible primitives | React Aria Components |
| i18n | Typed message modules per locale (`satisfies` the English shape), no library. A missing key is a type error, there is no build-time network access, and other locales load lazily |
| Passkeys | Native `PublicKeyCredential.parseCreationOptionsFromJSON` / `parseRequestOptionsFromJSON` and `toJSON()` |
| Billing | `@paddle/paddle-js` |
| Bot challenge | Turnstile script, explicit render |
| Lint and format | Biome |
| Unit and component tests | Vitest, Testing Library, MSW |
| Worker tests | Vitest in Node. The proxy uses only web-standard APIs, so it runs unchanged in Node and workerd; workerd itself is exercised by `pnpm dev` and `pnpm preview` |
| End-to-end and accessibility | Playwright with `axe-core`, virtual WebAuthn authenticator |
| Package manager | pnpm 12 with `minimumReleaseAge`, `trustPolicy: no-downgrade`, `strictDepBuilds` and an `allowBuilds` list (`esbuild`, `workerd`) |
| Tool runtime | Node.js active LTS pinned in `.nvmrc` and `engines` |
| Dependency updates | Renovate, 14-day minimum release age, weekly grouped PRs, no automerge for runtime packages |

Runtime dependencies are exactly: `react`, `react-dom`, `@tanstack/react-router`, `@tanstack/react-query`, `openapi-fetch`, `react-aria-components`, `uqr` (TOTP QR code, zero dependencies, loaded only on the security page), `@paddle/paddle-js` (phase 4). Everything else is a dev dependency. A new runtime dependency needs a justification in its PR.

No form library, no validation library, no date library, no state library, no WebAuthn library: native forms, `FormData`, HTML constraint validation, `Intl` and the WebAuthn JSON APIs cover those needs.

### 4.1 Why these choices

- **Workers with static assets over Pages.** Pages is still supported, but Cloudflare steers new projects to Workers and ships new features there. Workers provides everything needed today: `not_found_handling: "single-page-application"`, `run_worker_first: ["/api/*"]`, `_headers`, secrets, version previews, rollback and a pinned `compatibility_date`.
- **React as a client-only SPA.** Largest ecosystem and maintenance pool, first-class libraries for every integration this plan needs. Running no React on the server removes the attack surface of server rendering (the 2025 Server Components RCE class does not apply).
- **No SSR or Astro for the app.** The app is a stateful, authenticated screen tree; server rendering would put the session at the edge and add a hop to every page. Astro is reserved for a future public site (§14).

### 4.2 Browser support

Browsers released in the last 2 years (Chrome, Edge, Firefox, Safari, including iOS). This guarantees the WebAuthn JSON APIs, `Sec-Fetch-*` headers, CSS cascade layers used by Tailwind v4 and `BroadcastChannel`. Older browsers get a static "browser not supported" page instead of a broken app.

---

## 5. Architecture

### 5.1 Request flow

```
Browser ──HTTPS──▶ app.example.com  (Worker with static assets)
                     ├─ /*       assets from the edge, SPA fallback to index.html, no Worker invocation
                     └─ /api/*   Worker proxy
                                   + Access service token
                                   forwards an allowlist of headers
                                   ▼
                          origin.example.com  (same zone, Cloudflare Access)
                                   ▼  Cloudflare Tunnel
                                 backend app:8080
```

### 5.2 Repository layout

```
.
├── PLAN.md
├── README.md
├── CHANGELOG.md
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── biome.json
├── vite.config.ts
├── vitest.config.ts
├── wrangler.json                 development defaults, env.staging, env.production
├── pnpm-workspace.yaml           supply-chain settings
├── renovate.json
├── openapi.json                  backend contract
├── openapi.lock                  backend commit and SHA-256 of openapi.json
├── scripts/                      size budget, same-zone check
├── public/
│   ├── _headers
│   └── .well-known/security.txt
├── worker/
│   ├── index.ts                  fetch handler
│   ├── proxy.ts
│   └── proxy.test.ts
├── src/
│   ├── main.tsx
│   ├── router.tsx
│   ├── styles.css
│   ├── core/                     upstream-owned building blocks
│   │   ├── api/                  client.ts, problem.ts, schema.d.ts (generated), pending.ts
│   │   ├── session/              session query, guards, step-up, sign-out across tabs
│   │   ├── org/                  active organization, permission checks
│   │   ├── billing/              entitlements, Paddle loader, upgrade dialog
│   │   ├── challenge/            Turnstile
│   │   ├── passkeys/             WebAuthn ceremonies
│   │   ├── i18n/                 en.ts, es.ts, locale detection
│   │   └── ui/                   Button, Field, Dialog, Table, Toast, Layout
│   ├── features/                 upstream-owned screens, one folder per backend module
│   │   ├── auth/
│   │   ├── account/
│   │   ├── orgs/
│   │   ├── billing/
│   │   └── privacy/
│   ├── routes/
│   │   ├── __root.tsx
│   │   ├── (core)/               public upstream routes (sign-in, email links)
│   │   ├── _authenticated.tsx    session guard and app layout
│   │   └── _authenticated/
│   │       ├── (core)/           signed-in upstream routes (home redirect, account settings)
│   │       ├── o/$orgId.tsx      organization layout: loads the organization, remembers it
│   │       └── o/$orgId/
│   │           ├── (core)/       organization settings
│   │           └── (app)/        product routes, always inside an organization
│   └── app/                      product-owned code
│       ├── product.ts            name and navigation
│       ├── messages/             product messages, en.ts and es.ts
│       ├── features/
│       └── theme.css
├── e2e/
│   ├── compose.yaml              backend image + PostgreSQL for tests
│   └── *.spec.ts
└── .github/workflows/
    ├── ci.yml
    └── deploy.yml
```

### 5.3 Feature folders

Each feature folder reads top-down and contains only what it needs:

```
features/orgs/
├── queries.ts        queryOptions and mutation hooks for this backend module
├── MembersPage.tsx
├── InviteDialog.tsx
└── RoleSelect.tsx
```

Route files only bind a URL to a feature component and its loader:

```tsx
export const Route = createFileRoute("/_authenticated/(core)/o/$orgId/settings/members")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(membersQuery(params.orgId)),
  component: MembersPage,
});
```

Queries are plain functions over the generated client:

```ts
export const membersQuery = (orgId: string) =>
  queryOptions({
    queryKey: ["orgs", orgId, "members"],
    queryFn: () => api.GET("/api/v1/orgs/{org_id}/members", { params: { path: { org_id: orgId } } }).then(unwrap),
  });
```

### 5.4 Product contract

The only extension point, deliberately small, like the backend `Module` trait:

```ts
export const product: Product = {
  name: "product_name",
  navigation: [{ to: "/", label: "product_nav_home" }],
};
```

`core` reads it to build the navigation and plan gates. Labels are message keys, so navigation is translated. Product routes live in `(app)` folders, product code in `src/app/`, product messages in `src/app/messages/` under keys prefixed with `product_`. Route groups do not merge across folders, so product routes sit under `_authenticated/o/$orgId/(app)/` to inherit the session guard and the organization context. Navigation items point at organization routes (`/o/$orgId/...`); the layout fills in the active organization.

### 5.5 Upgrade model

- This repository is the `upstream` remote of product repositories.
- Upstream never edits `src/app/` or any `(app)` route folder after the first release, so merges do not conflict.
- `openapi.json` follows a backend tag. Upgrading the backend means replacing it, running `pnpm api`, and fixing type errors.
- `CHANGELOG.md` lists breaking changes to `core` exports with a migration note.

---

## 6. Edge Worker

### 6.1 Configuration

`wrangler.json` holds development defaults at the top level and one block per deployed environment. The Vite plugin sets the assets directory and selects the environment from `CLOUDFLARE_ENV` at build time.

```json
{
  "name": "app",
  "main": "worker/index.ts",
  "compatibility_date": "2026-11-01",
  "assets": { "not_found_handling": "single-page-application", "run_worker_first": ["/api/*"] },
  "vars": { "ORIGIN_URL": "http://localhost:8080" },
  "env": {
    "staging": { "routes": [{ "pattern": "staging.example.com", "custom_domain": true }], "vars": { "ORIGIN_URL": "https://origin-staging.example.com" } },
    "production": { "routes": [{ "pattern": "app.example.com", "custom_domain": true }], "vars": { "ORIGIN_URL": "https://origin.example.com" } }
  }
}
```

Secrets: `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET` (`.dev.vars` locally).

### 6.2 Proxy

The whole proxy is one small file:

```ts
const requestHeaders = [
  "accept-language",
  "authorization",
  "content-length",
  "content-type",
  "cookie",
  "origin",
  "paddle-signature",
  "sec-fetch-site",
  "sec-gpc",
  "svix-id",
  "svix-signature",
  "svix-timestamp",
  "user-agent",
  "x-turnstile-token",
];

export async function proxy(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/v1/")) {
    return problem(404, "not-found", "Not found");
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return problem(413, "payload-too-large", "Payload too large");
  }
  const headers = pick(request.headers, requestHeaders);
  headers.set("cf-access-client-id", env.CF_ACCESS_CLIENT_ID);
  headers.set("cf-access-client-secret", env.CF_ACCESS_CLIENT_SECRET);
  try {
    return await fetch(new URL(url.pathname + url.search, env.ORIGIN_URL), {
      method: request.method,
      headers,
      body: request.body,
      redirect: "manual",
    });
  } catch {
    return problem(502, "unavailable", "Service unavailable");
  }
}
```

Rules it enforces:

1. Fixed target from config; the request never chooses the host.
2. Request headers are an allowlist of exactly what the backend reads, including `Authorization` for API keys and the Paddle and Svix webhook signatures. Incoming `cf-access-*` headers are never forwarded. Responses pass through unchanged, so the backend's own security headers reach the browser.
3. Paths outside `/api/v1/` are refused.
4. `CF-Connecting-IP` is left to Cloudflare. The deploy job fails if `ORIGIN_URL` is not in the zone of the app domain.
5. No caching. Backend responses are `no-store`.
6. Every proxy error is RFC 9457, so the client has one error path.

---

## 7. Client Core

### 7.1 Startup and session

- `main.tsx` starts `GET /me` and `GET /orgs` before React renders.
- `401` → `/sign-in?next=<path>`. `next` accepts relative same-origin paths only.
- The active organization lives in the URL (`/o/$orgId/...`). The personal organization is the default.
- Sign-out calls `POST /auth/logout`, clears the query cache and notifies other tabs through `BroadcastChannel`.

### 7.2 Routes

| Area | Routes |
|---|---|
| Public auth | `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`, `/verify-email`, `/magic-link`, `/auth/callback/$provider`, `/mfa`, `/accept-invitation` |
| Account | `/settings/profile`, `/settings/security`, `/settings/privacy` |
| Organization | `/o/$orgId` (product home), `/o/$orgId/settings/{general,members,roles,invitations,api-keys,billing,audit-log,data}` |

Sign-in offers passkeys first, then password, magic link and the OIDC providers from `GET /auth/providers`. Conditional mediation (passkey autofill) is not used: it would start a backend ceremony, which counts against the login rate limit, on every visit.

Pages opened from email links (`/verify-email`, `/magic-link`) consume their single-use token only when the user presses a button, so mail scanners that execute JavaScript cannot burn the link.

### 7.3 Problem handling

One `Problem` error built from `application/problem+json`, handled once in the query client:

| Problem type | Behavior |
|---|---|
| `unauthenticated` | Clear cache, go to `/sign-in?next=` |
| `mfa-required` | Go to `/mfa`, then return |
| `step-up-required` | Re-authentication dialog (password, authentication code or passkey), then retry the request once |
| `challenge-required` | Render Turnstile, then retry once with `x-turnstile-token` |

Both retries happen inside the API client middleware, so every call gets them without extra code. The dialogs load on demand and are not part of the initial JavaScript.
| `device-bound-required` | Explain that a hardware security key is required |
| `upgrade-required` | Upgrade dialog with `GET /billing/plans` |
| `rate-limited`, `unavailable` | Honor `Retry-After` |
| `invalid-request`, `conflict` | Show `detail` on the form |
| other | Generic error with `x-request-id` |

The backend does not read an `Idempotency-Key`, so the client does not send one; the recovery middleware retries a request only after the backend refused it, so no effect is duplicated.

### 7.4 Forms

One pattern: a native `<form>` with HTML constraints, `FormData` read in the submit handler, a mutation, and server `detail` shown under the form. Messages come from the typed message modules.

### 7.5 Billing

1. `GET /orgs/{id}/billing` gives entitlements, subscriptions and `checkout`.
2. Paddle.js loads only on the billing screen.
3. `Checkout.open` receives `checkout.custom_data` unchanged.
4. After `checkout.completed`, the overview query is refetched with backoff for up to 30 s, until the webhook is applied.
5. "Manage subscription" opens the URL from `POST /orgs/{id}/billing/portal`.
6. `useEntitlement("feature")` and `<RequireFeature>` gate UI; the backend `402` stays the authority.

### 7.6 Internationalization

- `en` and `es`. Signed out: `navigator.languages`. Signed in: `me.locale`; changing the UI language updates the account.
- Dates and numbers through `Intl`.
- A message key missing in any locale fails the build.

---

## 8. Security

### 8.1 Headers (`public/_headers`)

```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self' https://challenges.cloudflare.com https://cdn.paddle.com; style-src 'self' 'unsafe-inline' https://cdn.paddle.com https://sandbox-cdn.paddle.com; img-src 'self' data:; font-src 'self'; connect-src 'self' https://*.paddle.com; frame-src https://challenges.cloudflare.com https://*.paddle.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; require-trusted-types-for 'script'; trusted-types default; upgrade-insecure-requests
  Cross-Origin-Opener-Policy: same-origin-allow-popups
  Cross-Origin-Resource-Policy: same-origin
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(self "https://buy.paddle.com" "https://sandbox-buy.paddle.com"), publickey-credentials-get=(self), publickey-credentials-create=(self)
/assets/*
  Cache-Control: public, max-age=31536000, immutable
```

Why each third-party entry exists:

| Entry | Needed by |
|---|---|
| `script-src https://challenges.cloudflare.com`, `frame-src https://challenges.cloudflare.com` | Turnstile |
| `script-src https://cdn.paddle.com` | Paddle.js loader |
| `style-src https://cdn.paddle.com https://sandbox-cdn.paddle.com` | Paddle.js stylesheet |
| `frame-src https://*.paddle.com`, `connect-src https://*.paddle.com` | Paddle checkout overlay and price previews |
| `style-src 'unsafe-inline'` | Paddle.js and React Aria inject `<style>` elements |
| `Permissions-Policy: payment=(self "https://buy.paddle.com" "https://sandbox-buy.paddle.com")` | Apple Pay and Google Pay inside the Paddle checkout frame (`allow="payment"`) |
| `Cross-Origin-Opener-Policy: same-origin-allow-popups` | Payment popups opened from the checkout (PayPal) keep their opener |

Scripts stay strict: no inline scripts, no `eval`, three allowed hosts, and a Trusted Types `default` policy that allows exactly two script URLs and HTML only when it contains no `<` (CSS text, never markup). `'unsafe-inline'` for styles is the one concession; exploiting it needs an HTML injection first, which Trusted Types blocks. Paddle.js was loaded for real under this policy with zero violations (see phase 4). HSTS with preload is set at Cloudflare. A CSP reporting endpoint waits for the backend `client-errors` endpoint.

### 8.2 Client rules

- No `dangerouslySetInnerHTML`; Trusted Types enforces it at runtime.
- URL fragment tokens and OIDC parameters are removed with `history.replaceState` before anything else runs.
- Recovery codes and API key secrets live only in component state, never in the query cache.
- `localStorage` holds UI preferences only.
- No analytics, pixels or external fonts. A product adding analytics gates it on `useConsent("analytics")`.
- MSW and mock data are excluded from production builds; CI fails if the production bundle contains them.

### 8.3 Supply chain

- `pnpm-lock.yaml` committed, `--frozen-lockfile` everywhere, install scripts blocked except an allowlist.
- 14-day minimum release age in pnpm and Renovate.
- `pnpm audit` on every PR and nightly.
- GitHub Actions pinned by commit SHA, minimal `permissions:`, linted with `zizmor`.
- Deploy only from CI with a scoped Cloudflare API token stored in a protected GitHub environment.

---

## 9. Environments

Cookies, the CSRF check and the WebAuthn RP id all depend on `APP_PUBLIC_ORIGIN`.

| Environment | Frontend | Backend | Scope |
|---|---|---|---|
| Local | `http://localhost:5173` | Docker, `APP_PUBLIC_ORIGIN=http://localhost:5173` | Full flows |
| Preview | Worker version preview URL, behind Cloudflare Access | MSW mocks from `openapi.json` | UI review, with a "mock data" banner |
| Staging | `staging.example.com` | Staging backend, Paddle sandbox | Full flows |
| Production | `app.example.com` | Production backend | Full flows |

---

## 10. Testing

| Layer | Tooling | Covers |
|---|---|---|
| Types and lint | `tsc`, Biome | Contract and code rules |
| Unit and component | Vitest, Testing Library, MSW | Problem handling, guards, forms, gates |
| Worker | Vitest | Header allowlist, webhook and API key forwarding, refused paths, secrets, error shape |
| End to end | Playwright against the real backend | Sign-up → verify → sign-in → TOTP → passkey → invite → role change → checkout (Paddle mocked) → export → erasure |
| Accessibility | axe in every E2E route | WCAG 2.2 AA |
| Budgets | `scripts/size-budget.ts` (gzip of the static import closure of the entry plus the route chunks of each landing page), Lighthouse CI | 150 KB for the first load of sign-in and of the signed-in home, performance ≥ 95 on sign-in |

---

## 11. CI and Deploy

### 11.1 Scripts

| Script | Does |
|---|---|
| `pnpm dev` | Vite with the Worker in workerd, proxying to the local backend |
| `pnpm api` | Regenerates `src/core/api/schema.d.ts` from `openapi.json` |
| `pnpm check` | Biome, `tsc`, Vitest |
| `pnpm build` | Production build and size budget |
| `pnpm preview` | Production build served by workerd with the real `_headers` |
| `pnpm check-zone` | Same-zone check against the built configuration |
| `pnpm e2e` | Playwright with `e2e/compose.yaml` (phase 2) |

### 11.2 Pipeline

| Stage | Gate |
|---|---|
| PR | `check`, contract diff (`pnpm api` must not change files), `e2e`, budgets, `pnpm audit`, `zizmor` |
| Merge to `main` | `wrangler versions upload`, then deploy to staging |
| Release tag | Same-zone check, `wrangler deploy` to production |
| Rollback | `wrangler rollback` to the previous version |

### 11.3 Cloudflare setup

1. Worker custom domain `app.example.com`, in the same zone as `origin.example.com`.
2. Access service token for the Worker, allowed by the `origin.` Access policy.
3. Backend `APP_PUBLIC_ORIGIN=https://app.example.com`.
4. Paddle and Resend webhooks on `https://app.example.com/api/v1/webhooks/{paddle,resend}`, as the backend documents; the Worker forwards them.
5. Google OAuth redirect URI `https://app.example.com/auth/callback/google`.
6. Turnstile widget for the app and staging hosts.
7. WAF and rate limiting rules on `/api/*` as the first layer.

---

## 12. Delivery Phases

Each phase ends with green CI and a tagged release.

### Phase 1 — Foundation
- Scaffold, strict tooling, Renovate, CI and deploy workflows
- Worker proxy with tests, `wrangler.json`, `_headers`
- API client, problem handling, router, query client, i18n, base UI and layout
- Local development against the backend in Docker

Exit: on staging, `GET /api/v1/me` through the Worker returns a `401` problem, and the backend sees the visitor IP.

Status: done locally. Verified against the real backend (PostgreSQL 18) through the Worker in workerd, in development and in the production build: redirect to sign-in, wrong password message, sign-in, `HttpOnly` session cookie unreadable from JavaScript, CSRF check passing through the proxy, sign-out, English and Spanish, and zero CSP or Trusted Types violations. 22 unit tests. Implementation notes:
- Initial JavaScript is 120 KB gzip; React Aria is the largest part.
- React Aria injects one `<style>` element for press handling. The CSP allows it by hash instead of `'unsafe-inline'`.
- A session lost while signed in triggers a full navigation to sign-in, which also drops every cached response. The first load uses a router redirect instead.
- Staging verification needs real Cloudflare credentials.
- End-to-end tests are not in CI yet: they need a running backend built from its repository. The flows above were run by hand with Playwright.

### Phase 2 — Authentication and account
- Sign-up, email verification, sign-in with password, magic link, passkeys and OIDC
- MFA, step-up retry, Turnstile challenge, sign-out across tabs
- Profile, security settings (password, TOTP, recovery codes, passkeys, linked accounts, sessions, security log)

Exit: E2E covers sign-up → verify → sign-in → TOTP → passkey sign-in → session revoke against the real backend.

Status: done locally. Four end-to-end tests pass against the real backend, both in development and against the production build with the full CSP, five runs in a row: sign-up → email confirmation → passkey registration (virtual authenticator) → TOTP with recovery codes → password sign-in with a recovery code → passkey sign-in → signing out another device; magic link and password reset; a real Turnstile challenge with Cloudflare's test keys, retried by the client. 29 unit tests, including the recovery middleware. Implementation notes:
- Tokens from email links and OIDC callbacks are captured and removed from the URL in `main.tsx`, before React or the router run.
- A Trusted Types `default` policy allows exactly one script URL (Turnstile); the CSP pins policy names with `trusted-types default`.
- The QR code for TOTP is rendered as SVG paths from `uqr` (no `innerHTML`), loaded only with the security page.
- The step-up dialog accepts a passkey; if it belongs to another account, the app reloads instead of retrying the original request as that user.
- Changing the language remounts the tree under the new locale; the account locale wins once signed in.
- End-to-end tests read emails from the backend log (`E2E_MAIL_LOG`) and need a freshly started backend: the sign-up and reset limit is 10 per hour per IP, kept in memory.
- Initial JavaScript is 129.5 KB gzip.

### Phase 3 — Organizations
- Organization switcher, permission-aware UI
- Members, roles, invitations, API keys, audit log, ownership transfer, deletion

Exit: a member without `members.invite` sees no invite action, and a forced request shows the `403` handling.

Status: done locally. A two-user end-to-end test passes against the real backend and the production build: the owner creates an organization and invites a member; the member accepts from the email link, sees two members but no invite form and no API keys tab, gets `403` when forcing the invitation request, and sees the forbidden page on the API keys URL; the owner creates a custom role and an API key (secret shown once), reads them in the audit log, promotes the member to admin, transfers ownership and leaves, after which the organization URL answers "Page not found". The full suite (5 tests) passed three runs in a row. Implementation notes:
- `/` redirects to the last organization used, or the personal one. The organization id lives in the URL, so tabs and shared links stay independent.
- Settings routes check the permission in `beforeLoad` from the cached organization (`requirePermission`) and the tabs hide what the member cannot open. The backend stays the authority.
- Built-in roles are recognized by `builtin`, never by name, since names are display text.
- Destructive actions (remove member, delete role, revoke key, transfer, delete, leave) go through one `ConfirmButton`.
- An invitation token is kept in `sessionStorage` until accepted, so it survives signing in, signing up and confirming the email in between.
- A non-member opening an organization gets "Page not found", matching the backend, which does not reveal whether the organization exists.
- Initial JavaScript is 137.6 KB gzip. The English message catalog is the part that grows with each phase; splitting it per feature is the next lever if the budget gets tight.

### Phase 4 — Billing
- Plans, Paddle checkout, post-checkout refresh, portal, entitlement gates, upgrade dialog

Exit: a sandbox checkout on staging unlocks a gated screen without reload.

Status: done locally. An end-to-end test runs against the real backend and the production build: the gated "Priority support" card shows the upgrade prompt, the billing page marks Free as current, the Pro card shows the price from `PricePreview`, the checkout receives the plan price and the backend's `custom_data` (with the checkout token) unchanged, `checkout.completed` shows "Activating your plan…", a signed `subscription.created` webhook is delivered to the backend, and the page and the gated card switch to Pro without a reload. Paddle.js is stubbed in that test; the real script was also loaded from the CDN under the production CSP with zero violations. Implementation notes:
- Paddle.js loads only when the billing page or a price preview needs it (`import()`), so it is not part of the initial JavaScript.
- Entitlements come from `GET /orgs/{id}/billing`. `RequireFeature` fails closed: a member without `billing.read` sees the upgrade prompt, not the feature.
- The backend reports `"free"` as a plan when nothing is paid; the UI relies on that instead of counting plans.
- Plan feature labels come from `product.features` (message keys), limits have core labels.
- The real Paddle.js needed two policy changes, found by loading it under the production CSP: its stylesheet host and inline `<style>` (now allowed, see §8.1), and an `innerHTML` with CSS only (allowed by the Trusted Types rule "no `<`").
- End-to-end sign-ups now go straight to the backend API with a distinct `CF-Connecting-IP` per user, then confirm the email in the browser. Only the form test and the Turnstile test count against the per-IP limit.
- Not exercised: the customer portal and a real sandbox checkout. Both need Paddle sandbox credentials and an approved domain.
- Initial JavaScript is 139.2 KB gzip.

### Phase 5 — Privacy
- Consents with GPC, user and organization exports, erasure with grace period

Exit: a browser with GPC shows the withdrawn purposes; export download and erasure cancellation work end to end.

Status: done locally. Two end-to-end tests run against the real backend and the production build: consents granted in the UI survive a reload; the same browser then sends `Sec-GPC: 1`, which passes through the Worker proxy, and the backend withdraws the advertising consent (shown as "Turned off by Global Privacy Control") while analytics stays granted; personal and organization exports are requested, built by the backend job, downloaded and checked for the `backend-export-v1` format and the user's data; account deletion is scheduled with its date shown and then cancelled. The full suite (8 tests) passed three runs in a row. Implementation notes:
- `privacyPolicyVersion` lives in `src/app/product.ts`; every consent change records it.
- Consent checkboxes are uncontrolled and keyed by the server state, so a click shows at once and a rejected or GPC-overridden change snaps back to the server value.
- Exports poll every 2 s only while one is pending. Downloads go through the API client, so the step-up dialog covers them, and are saved from a `Blob`.
- The organization Data tab appears only for owners, matching the backend rule.
- `useConsent(purpose)` is the hook products use to gate analytics or marketing code.
- Initial JavaScript is 141.0 KB gzip.

### Phase 6 — Developer experience
- Example product feature (`notes`) in `src/app/` against the backend `modules/_template`
- Guides in `docs/`: add a screen, upgrade from upstream, deploy, Cloudflare setup

Exit: a new screen for a new backend module is added in under 30 minutes using only the guide.

Status: done locally. Guides live in `docs/`: adding a screen, upgrading, deployment with Cloudflare setup, and testing. The full end-to-end suite (8 tests) passes against the production build and the unmodified backend.

Exit check: an independent agent built the example `notes` screen (the frontend counterpart of the backend's `modules/_template`) using only `docs/adding-a-screen.md`, the existing code and an acceptance spec. Type checks and the size budget passed on the first run, and the result passed an end-to-end test for a writer and a read-only member. Its feedback (import paths, the source of `Form`, a delete example, when to use `ConfirmButton`) was folded into the guide, which now contains the complete page. Implementation notes:
- The frontend never changes the backend repository. `openapi.json` is always the contract the backend publishes; a product that adds a backend module regenerates it in its own backend repository and copies it here. The boilerplate therefore does not ship the `notes` screen, since the backend boilerplate does not register `_template`; the guide carries its code instead.
- `Product` gained `permissions`, `events` and per-item `permission` on navigation, so product modules label their permissions and audit events and hide navigation the member cannot use.
- `TextField` gained `multiline`.

## 13. Decisions

| Topic | Decision |
|---|---|
| Hosting | Cloudflare Workers with static assets; the Worker runs only on `/api/*` |
| Rendering | Client-only React SPA; no SSR, no Server Components |
| API origin | Same origin `/api`, proxied to `origin.example.com` in the same zone |
| Authentication | Backend cookie only; the frontend holds no credentials |
| Contract | `openapi.json` pinned to a backend tag; generated types checked in CI |
| Dependencies | Seven runtime packages; native platform APIs before libraries |
| Previews | Mock-backed and Access-protected; full flows on staging |
| Locales | `en`, `es` |

## 14. Future

- **Public website.** A separate Astro project (static output) on `www.example.com`, deployed as its own Worker. It shares design tokens with the app and never handles the session. Astro is owned by Cloudflare since January 2026, remains MIT licensed, and runs its dev server on workerd.
- **Realtime updates.** If the backend ever exposes server-sent events, post-checkout polling can follow them; until then polling is the design.

## 15. References

- Backend: `README.md`, `PLAN.md`, `crates/kernel/src/http.rs`, `modules/identity/src/{cookies,service,oidc}.rs`, `deploy/cloudflared/config.yaml`, `openapi.json`
- Workers static assets routing — https://developers.cloudflare.com/workers/static-assets/routing/worker-script/
- Wrangler configuration — https://developers.cloudflare.com/workers/wrangler/configuration/
- Workers vs Pages compatibility matrix — https://developers.cloudflare.com/workers/static-assets/compatibility-matrix
- Cloudflare HTTP request headers — https://developers.cloudflare.com/fundamentals/reference/http-request-headers/
- Cloudflare acquires Astro — https://secure.businesswire.com/news/home/20260116386991/en/Cloudflare-Acquires-Astro-to-Accelerate-the-Future-of-High-Performance-Web-Development
- Paddle webhook signature verification — https://developer.paddle.com/webhooks/signature-verification

## 16. Audit (2026-11-25)

A full review of the code (an independent reviewer plus a configuration and bundle pass) found these defects, all fixed and covered by tests where testable:

| Finding | Fix |
|---|---|
| A step-up with a passkey from another account replayed the original request as that account | The dialog cancels the retry and reloads when the account changed |
| A late finish from a closed step-up could clear a newer one; concurrent step-ups failed | Recoveries finish once, only while current; concurrent step-ups share one dialog |
| A failed Turnstile or Paddle.js load stayed cached until reload | The loaders forget a rejected load |
| The challenge widget could render after its dialog closed | The effect ignores loads that finish after unmount |
| An email-link token was visible to every page, so `/accept-invitation` could read the verification token; the invitation was kept per tab | URL tokens are scoped to the path they arrived on; the invitation is kept in `localStorage` for its 7-day lifetime |
| OIDC-only users could not step up | The step-up dialog offers the linked providers |
| An expired session on an uncached screen showed a dead-end error; "Try again" did not rerun loaders | The error page sends unauthenticated users to sign-in and retries with `router.invalidate()` |
| Organizations that require two-step verification or a hardware key showed a generic error, and `/` kept returning there | The error page explains it and links to security settings; a failing organization is no longer remembered |
| The Cloudflare deploy token was visible to install scripts, tests and the build | It is set only on the zone check and deploy steps |
| `payment=()` blocked Apple Pay and Google Pay in the Paddle frame; COOP `same-origin` cut payment popups | `payment` allowed for the Paddle checkout hosts; COOP `same-origin-allow-popups` |
| The size budget missed the signed-in first load (186 KB) | The organization switcher is a disclosure list instead of a React Aria menu, the create dialog loads on demand (144 KB); the budget now checks both landing pages |
| A member without `billing.read` saw an upgrade prompt in a paid organization | `RequireFeature` renders nothing on `403` |
| The member role picker kept an unsaved role after an error and offered "Owner" to non-owners | It resets on error and lists "Owner" only for owners |
| The proxy refused webhooks and dropped `Authorization`, although the backend expects Paddle and Resend webhooks and API-key clients on the app host; it also stripped the backend's security headers from responses | The proxy forwards webhooks with their signatures and API keys, and returns backend responses unchanged; the checkout test now delivers its webhook through the app host |
