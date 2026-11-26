# Deployment

The frontend is one Cloudflare Worker with static assets. Assets are served from the edge; only `/api/*` runs the Worker, which proxies to the backend through Cloudflare Tunnel.

## Environments

| Environment | Host | Backend `APP_PUBLIC_ORIGIN` | Deployed by |
|---|---|---|---|
| Local | `http://localhost:5173` | `http://localhost:5173` | `pnpm dev` |
| Staging | `staging.example.com` | `https://staging.example.com` | push to `main` |
| Production | `app.example.com` | `https://app.example.com` | tag `v*` |

Session cookies, the CSRF check and the passkey relying party all depend on `APP_PUBLIC_ORIGIN`, so each environment needs its own backend origin.

## Cloudflare setup

Do this once per environment.

1. **Zone.** The app host and the backend origin host (`origin.example.com`) must be in the same Cloudflare zone. Only then do Worker subrequests keep the visitor's IP in `CF-Connecting-IP`, which the backend uses for rate limits and new-network alerts. `pnpm check-zone` enforces this on every deploy.
2. **Access.** Create an Access service token and add it to the Access policy of the origin hostname.
3. **Worker secrets.**

   ```sh
   pnpm wrangler secret put CF_ACCESS_CLIENT_ID --env production
   pnpm wrangler secret put CF_ACCESS_CLIENT_SECRET --env production
   ```

4. **Hostnames.** Set the custom domain and `ORIGIN_URL` for each environment in `wrangler.json`.
5. **Webhooks.** Point the Paddle notification destination at `https://app.example.com/api/v1/webhooks/paddle` and the Resend webhook at `https://app.example.com/api/v1/webhooks/resend`, as the backend documents. The Worker forwards them with their signature headers; the backend verifies them.
6. **Edge rules.** Add WAF managed rules and a rate limiting rule on `/api/*`. HSTS with preload is set at the zone.

## Third-party services

| Service | What to configure |
|---|---|
| Paddle | Client-side token and environment (`PADDLE_CLIENT_TOKEN`, `PADDLE_ENVIRONMENT`); approve the app domain under Checkout settings |
| Turnstile | Required: the backend refuses to start in production without its secret. A widget for the app and staging hosts; the site key goes in `TURNSTILE_SITE_KEY`, the secret in the backend |
| Google (OIDC) | Redirect URI `https://app.example.com/auth/callback/google` |

## GitHub

Create the environments `staging` and `production` with:

- secrets `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit, Zone: Read) and `CLOUDFLARE_ACCOUNT_ID`;
- variables `TURNSTILE_SITE_KEY`, `PADDLE_CLIENT_TOKEN` and `PADDLE_ENVIRONMENT`.

Protect `production` with required reviewers. The deploy workflow runs `pnpm check`, builds for the target environment, checks the zone, then runs `wrangler deploy`.

## Release

```sh
git tag v1.2.0
git push origin v1.2.0
```

## Rollback

```sh
pnpm wrangler rollback --env production
```

The API stays compatible within `/api/v1`, so rolling back the frontend alone is safe.
