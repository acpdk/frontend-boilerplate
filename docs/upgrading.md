# Upgrading from upstream

Product repositories start as a copy of this boilerplate and keep it as the `upstream` remote.

```sh
git remote add upstream https://github.com/acpdk/frontend-boilerplate.git
git fetch upstream
git merge upstream/main
```

## Who owns what

| Path | Owner | Upstream changes it? |
|---|---|---|
| `src/app/` | Product | Only the first release ships an example |
| `src/routes/**/(app)/` | Product | Same |
| `e2e/plans.toml` | Product (example plans for tests) | Same |
| `src/core/`, `src/features/`, `src/routes/**/(core)/`, `scripts/` | Upstream | Yes |
| `src/core/ui/dk/` | The design repository, through `pnpm design` | Yes; never edit by hand |
| `src/app/theme.css` | Product (the seal color) | Only the first release ships an example |
| `deploy/Caddyfile`, `Dockerfile`, `.github/` | Upstream | Yes |
| `deploy/cloudflared/config.yaml`, `deploy/compose.yaml` | Upstream, with product values | Yes; resolve hostnames by hand |
| `openapi.json`, `openapi.lock` | Product (from its backend repository) | Yes; always take your backend's version |

Keep product changes out of upstream-owned paths. If you need something there, propose it upstream instead, so the next merge does not conflict.

## After a merge

1. Read `CHANGELOG.md` for breaking changes to `core` exports and the migration notes.
2. Regenerate the contract from your backend and the generated types:

   ```sh
   cp ../backend/openapi.json .
   pnpm api
   ```

3. `pnpm install --frozen-lockfile`, then `pnpm check`, `pnpm build` and `pnpm e2e`. TypeScript points at every call site that a contract or `core` change broke.
4. If `deploy/Caddyfile` changed, run the end-to-end tests against `pnpm build && pnpm preview`: any CSP or Trusted Types violation fails them.

## Dependencies

Dependabot opens grouped pull requests weekly. pnpm refuses versions younger than 14 days (`minimumReleaseAge`), Dependabot waits 60 days for major versions, and only `esbuild` may run install scripts (`allowBuilds`). Do not merge dependency updates without the full check and end-to-end run.

## Upgrading the backend

When the backend boilerplate publishes a release, update your backend first, deploy it to staging, then copy its `openapi.json` here. The API is versioned under `/api/v1` and only changes additively within a version, so the previous frontend keeps working while you roll out.
