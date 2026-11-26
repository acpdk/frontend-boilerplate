# Testing

| Layer | Command | Runs against |
|---|---|---|
| Lint, format, types | `pnpm check` (Biome, `tsc`) | Source |
| Unit and component | `pnpm check` (Vitest) | jsdom and Node |
| Size budget | `pnpm build` | Production build: 150 KB gzip for the first load of sign-in and of the signed-in home |
| End to end | `pnpm e2e` | A running frontend and backend |

## Local backend for end-to-end tests

Start PostgreSQL 18 and the backend with:

```sh
APP_ENV=development
APP_PUBLIC_ORIGIN=http://localhost:5173
APP_LOG_FORMAT=json
IDENTITY_BREACH_CHECK=false
IDENTITY_TURNSTILE_SECRET=1x0000000000000000000000000000000AA
BILLING_PLANS_FILE=<frontend>/e2e/plans.toml
PADDLE_WEBHOOK_SECRET=pdl_ntfset_e2e
```

plus the usual database and key variables from the backend README, with the JSON log written to a file. The Turnstile secret is Cloudflare's always-passing test key. Run the backend on the same machine as the tests: it trusts `CF-Connecting-IP` only from `APP_TRUSTED_PROXIES`, loopback by default.

## Running

```sh
VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA VITE_PADDLE_CLIENT_TOKEN=test_e2e pnpm build
pnpm preview
E2E_MAIL_LOG=/path/to/backend.log pnpm e2e
```

| Variable | Default | Purpose |
|---|---|---|
| `E2E_BASE_URL` | `http://localhost:5173` | Frontend |
| `E2E_BACKEND_URL` | `http://localhost:8080` | Direct backend calls for sign-ups |
| `E2E_MAIL_LOG` | required | Backend log; tests read verification and invitation links from it |
| `E2E_PADDLE_WEBHOOK_SECRET` | `pdl_ntfset_e2e` | Signs simulated Paddle webhooks |

Run against the production build: every test fails on any CSP or Trusted Types violation, which is how third-party scripts are kept honest.

## What the helpers do

- `signUp` creates the account through the backend API with a distinct `CF-Connecting-IP`, then confirms the email in the browser. Only `signUpWithForm` and the Turnstile test go through the per-IP limit (10 sign-ups, resets or magic links per hour, in memory), so start each full run on a fresh database, since the backend stores its rate limits in PostgreSQL.
- `totp` computes codes from a secret; `addVirtualAuthenticator` gives Chromium a passkey device.
- Paddle.js is replaced by `e2e/paddle-stub.js` in the checkout test; the test signs the webhook itself and delivers it through the app host, as Paddle does.

## Writing tests

- Find elements by role and accessible name, as a user would. A test that needs a `data-testid` usually points at an accessibility gap.
- Wait for the page you navigated to (a heading) before typing.
- Use `page.request` for setup that another test already covers through the UI.
