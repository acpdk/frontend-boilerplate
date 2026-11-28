# Deployment

The frontend runs on the backend's VPS as its own compose stack (`deploy/compose.yaml`, project `frontend`):

- `web` ×2: Caddy serving the built SPA and proxying `/api/v1/*` to the backend's `app:8080`.
- `cloudflared` ×2: a Cloudflare Tunnel that publishes `app.example.com`. The VPS opens no port.

`web` joins the backend's `backend_edge` network. That is how it reaches `app`, and why the backend trusts the `CF-Connecting-IP` it forwards (the backend's `APP_TRUSTED_PROXIES` is that network). Nothing in the backend's stack or repository changes.

## Environments

| Environment | Host | Image | Backend `APP_PUBLIC_ORIGIN` |
|---|---|---|---|
| Local | `http://localhost:5173` | `pnpm dev` or `pnpm preview` | `http://localhost:5173` |
| Staging | `staging.example.com` | `ghcr.io/<repo>:staging` | `https://staging.example.com` |
| Production | `app.example.com` | `ghcr.io/<repo>:vX.Y.Z` | `https://app.example.com` |

Session cookies, the CSRF check and the passkey relying party all depend on `APP_PUBLIC_ORIGIN`, so it must equal the frontend host.

## First deploy

On the VPS, with the backend stack already running:

```sh
git clone <frontend repository> /opt/frontend && cd /opt/frontend/deploy
cloudflared tunnel create frontend
cp ~/.cloudflared/<tunnel-id>.json secrets/cloudflared_credentials.json
chmod 0700 secrets && chmod 0444 secrets/cloudflared_credentials.json
cloudflared tunnel route dns frontend app.example.com
cp .env.example .env
```

Then:

1. Put the tunnel id and the app host in `cloudflared/config.yaml`.
2. Set `WEB_IMAGE` in `.env` to the digest printed by the release job.
3. Start the stack:

   ```sh
   docker compose --env-file .env up -d --wait
   ```

## Cloudflare

- **Cache.** `/assets/*` is sent with `Cache-Control: public, max-age=31536000, immutable`; keep the default cache behavior (or a cache rule that respects origin headers) so the edge serves them. Pages are `no-cache`; API responses are `no-store`.
- **Security.** WAF managed rules, a rate limiting rule on `/api/*`, HSTS with preload on the zone.
- **Robots.** The app is never indexed: `robots.txt` disallows everything, `index.html` carries `noindex, nofollow` and Caddy adds `X-Robots-Tag: noindex, nofollow, noarchive` to every response, including `/api`. Turn off any Cloudflare managed `robots.txt` on this hostname so it does not replace the app's own. A crawler that obeys `robots.txt` never sees the `noindex`; the tag and header cover the ones that ignore it.
- **Webhooks.** Point the Paddle notification destination at `https://app.example.com/api/v1/webhooks/paddle` and the Resend webhook at `https://app.example.com/api/v1/webhooks/resend`, as the backend documents. Caddy forwards them with their signature headers; the backend verifies them.

## Third-party services

| Service | What to configure |
|---|---|
| Paddle | Client-side token and environment (`PADDLE_CLIENT_TOKEN`, `PADDLE_ENVIRONMENT`); approve the app domain under Checkout settings |
| Turnstile | Required: the backend refuses to start in production without its secret. A widget for the app and staging hosts; the site key goes in `TURNSTILE_SITE_KEY` |
| Google (OIDC) | Redirect URI `https://app.example.com/auth/callback/google` |
| Mobile app ([`app-boilerplate`](https://github.com/acpdk/app-boilerplate)) | Optional. `APP_LINKS_APPLE_APP_IDS` (`TEAMID.bundle.id`, comma separated), `APP_LINKS_ANDROID_PACKAGE` and `APP_LINKS_ANDROID_FINGERPRINTS` (SHA-256 of the Play app signing and upload certificates, `AB:CD:…`). The build then writes `/.well-known/apple-app-site-association` (Universal Links and passkeys) and `/.well-known/assetlinks.json` (App Links and passkeys); without them neither file exists. Email links, the OIDC callback and invitations then open the app when it is installed. The backend needs the same Android certificates as base64url in `IDENTITY_ANDROID_APK_KEY_HASHES` |

## GitHub

Create the environments `staging` and `production` with the variables `TURNSTILE_SITE_KEY`, `PADDLE_CLIENT_TOKEN` and `PADDLE_ENVIRONMENT` (and, with a mobile app, the three `APP_LINKS_*` variables); they are compiled into the image. Protect `production` with required reviewers. `release.yml` needs no other secret: it pushes to GHCR with the workflow token.

## Release

```sh
git tag v1.2.0
git push origin v1.2.0
```

The release job builds the image with the production variables, pushes it with an SBOM and provenance, and prints `WEB_IMAGE=ghcr.io/<repo>@sha256:...` in its summary. On the VPS:

```sh
cd /opt/frontend/deploy
sed -i "s|^WEB_IMAGE=.*|WEB_IMAGE=ghcr.io/<repo>@sha256:...|" .env
docker compose --env-file .env up -d --wait
```

## Rollback

Set `WEB_IMAGE` to the previous digest and run `docker compose --env-file .env up -d --wait`. The API stays compatible within `/api/v1`, so rolling back the frontend alone is safe.
