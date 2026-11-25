# Changelog

## 0.6.0

- Example product screen `notes` against the backend `_template` module, with its end-to-end test.
- `Product` contract: permission labels, audit event labels, permission-gated navigation items.
- `TextField` `multiline`.
- Guides: adding a screen, upgrading from upstream, deployment and Cloudflare setup, testing. README points to them.
- The contract now includes the backend `_template` module (`openapi.lock` lists it in `app_modules`).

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
