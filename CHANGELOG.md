# Changelog

## 0.8.1

- The app is closed to search engines and bots: `public/robots.txt` disallows `/` for every user agent, `index.html` has `<meta name="robots" content="noindex, nofollow">`, and Caddy sends `X-Robots-Tag: noindex, nofollow, noarchive` on every response (static files, `/api` and errors). Covered by `e2e/robots.spec.ts`.

## 0.8.0

The interface is the DK design system (`acpdk/diseno-base`). See `docs/design.md`.

- `pnpm design` copies DK tokens, kit CSS, fonts and icons into `src/core/ui/dk/`; the design commit is in `design.lock`.
- Removed Tailwind CSS and React Aria Components. `src/core/ui` renders the kit's classes on native elements.
- Breaking for product code: `Section` → `Group`, `TextField` moved to `Field.tsx` (with `TextArea`, `SelectField`, `CheckList`), `Notice`/`Alert` moved to `Banner.tsx`, `Button` takes `onClick`, `pending`, `variant` (`primary`, `secondary`, `ghost`, `danger`, `danger-fill`), `size` and `block`; `Dialog` takes `onClose` and `actions`. `Product` gains `seal` and an optional `icon` per navigation item.
- Window: bar, navigation with the organization switcher, drawer on narrow screens, command palette (Ctrl K), settings shortcut (Ctrl ,).
- Settings is one page; account, security, privacy and organization sections are pages with Back. Role editing (`/o/$orgId/settings/roles/$roleId`) and two-step setup (`/settings/two-factor`) are pages. Theme (light, system, dark) and language apply at once from Settings.
- Destructive actions confirm with a question and its consequence; removing a passkey now asks first.

## 0.7.1

- Caddy: missing assets are `404` with `no-store` instead of cacheable for a year; body limit `1MiB` like the backend; `Server` removed from error responses; no-op `h2c` removed.
- Tunnel credentials documented as `0444` so cloudflared's non-root user can read them.

## 0.7.0

The frontend now runs on the backend's VPS instead of Cloudflare Workers.

- `Dockerfile`: Caddy 2.11.9 and the built SPA on the backend's distroless base image, non-root, read-only.
- `deploy/Caddyfile`: page and asset security headers, precompressed static files, immutable `/assets/*`, SPA fallback, `/api/v1/*` proxied to the backend replicas with least-connections balancing and retries on connection failure, RFC 9457 errors.
- `deploy/compose.yaml`: `web` ×2 and `cloudflared` ×2 with its own tunnel; `web` joins the backend's `backend_edge` network. The backend's stack is unchanged.
- `pnpm build` precompresses assets; `pnpm preview` runs Caddy with the production configuration; `pnpm dev` proxies `/api` through Vite.
- CI builds the image and validates the Caddyfile; `release.yml` pushes images to GHCR with SBOM and provenance.
- Removed the Worker proxy, Wrangler, `@cloudflare/vite-plugin`, `_headers`, the Access service token and the same-zone check.

## 0.6.3

Follows backend `9d6e05a` (same OpenAPI contract, new behavior in untyped responses):

- Email confirmation from another browser answers `login_required`; the page now explains it and links to sign-in instead of asking for a password. The same-browser confirmation no longer fails on the removed `password_required` field.
- OIDC linking answers `linked: true` and keeps the session; the callback returns to settings instead of failing.
- A running account erasure shows as in progress, without the cancel button.
- Docs: rate limits live in PostgreSQL (end-to-end runs need a fresh database), Turnstile is required in production, `CF-Connecting-IP` is trusted only from the backend's trusted proxies.

## 0.6.2

- The proxy conforms to the backend: it forwards Paddle and Resend webhooks with their signatures and API keys in `Authorization`, as the backend expects on the app host, and returns backend responses unchanged, security headers included. It forwards only the request headers the backend reads.
- `PLAN.md` §3.1 now lists how the frontend adapts to the backend as it is, instead of backend changes.

## 0.6.1

- Security: step-up with another account's passkey no longer replays the request as that account; URL tokens are scoped to their page; the deploy token is limited to the deploy steps.
- Recovery: concurrent step-ups share one dialog, stale dialogs cannot clear newer ones, failed Turnstile or Paddle loads are retried.
- OIDC-only users can step up with their provider.
- Invitations survive sign-up across tabs.
- Error page: signs out expired sessions, retries loaders, explains organization security requirements.
- Paddle checkout: Apple Pay, Google Pay and payment popups allowed.
- Signed-in first load from 186 KB to 144 KB: organization switcher without React Aria menus, create dialog on demand; the budget checks both landing pages.
- Member role picker resets on errors and hides "Owner" from non-owners; `RequireFeature` stays silent without `billing.read`.

## 0.6.0

- Guides: adding a screen for a backend module (with the complete `notes` example), upgrading from upstream, deployment and Cloudflare setup, testing. README points to them.
- `Product` contract: permission labels, audit event labels, permission-gated navigation items.
- `TextField` `multiline`.

## 0.5.0

- Privacy settings: consents per purpose with Global Privacy Control, personal data export, account deletion with a grace period and cancellation.
- Organization data export for owners.
- `useConsent(purpose)` for products; `privacyPolicyVersion` in `src/app/product.ts`.
- End-to-end tests for consents with GPC through the proxy, exports and deletion.

## 0.4.0

- Billing page: plans from the backend catalog, localized prices from Paddle, Paddle checkout with the backend's `custom_data`, confirmation until the webhook lands, customer portal.
- `RequireFeature` and `useEntitlement` to gate product features; upgrade prompt and `upgrade-required` handling.
- Paddle.js loaded on demand; CSP and Trusted Types adjusted after loading the real script (inline styles allowed, HTML without markup allowed).
- End-to-end checkout test with a Paddle stub and a signed webhook; end-to-end sign-ups go through the API with distinct client IPs.

## 0.3.0

- Organizations: switcher, creation, `/o/$orgId` routing with the last organization remembered.
- Organization settings: general and security requirements, members, invitations, custom roles, API keys (secret shown once), audit log.
- Ownership transfer, deletion and leaving, behind confirmation dialogs.
- Invitation acceptance that survives sign-in, sign-up and email confirmation.
- Permission-aware navigation and routes, with a forbidden page.
- Product routes now live inside an organization: `src/routes/_authenticated/o/$orgId/(app)/`.

## 0.2.0

- Sign-up, email confirmation, password reset, magic links, passkeys and OIDC sign-in.
- Two-step verification: TOTP with QR code, recovery codes, second-factor page, passkey as second factor.
- Step-up and Turnstile challenges handled once in the API client, with an automatic single retry.
- Settings: profile and language, passkeys, two-step verification, password, linked accounts, devices, security activity.
- Email-link and OIDC tokens removed from the URL before the app starts; Trusted Types default policy.
- Generated API types use unique operation ids (the backend contract repeats some).
- Playwright end-to-end tests with a virtual authenticator and CSP violation checks.

## 0.1.0

- Worker proxy for `/api/*` with header allowlists, Access service token and RFC 9457 errors.
- Typed API client generated from the backend contract at commit `1e1c157`.
- Problem handling, query client with transient retries, session guard and sign-out across tabs.
- Password sign-in, authenticated layout and product home example.
- English and Spanish messages with compile-time completeness.
- Security headers, strict CSP with Trusted Types, initial JavaScript budget.
- CI (checks, contract and generated files, audit, zizmor) and deploy workflows for staging and production.
