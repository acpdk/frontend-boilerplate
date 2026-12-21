# Known debt

Limits and shortcuts the template still carries, each with the reason and the phase that removes it. A pull request that adds one records it here; a pull request that touches one fixes it when that is cheap.

An entry is **critical** when it can break a security guarantee, leak a secret or corrupt data; **blocking** when it stops changes from being checked or merged; everything else is **minor**. Critical entries come first, and no phase closes with one open.

The phases are those of making the four boilerplates public: **2** (CI in tiers like [adkos](https://github.com/adkosdev/adkos): `ci-fast`, `ci-full`, `nightly`, merge queue, one local command per tier, coverage) and **3** (release tags and the remaining quality tools).

| Debt | Class | Why | Phase |
|------|-------|-----|-------|
| TypeScript stays on 6 and Dependabot skips 7 | Minor | `openapi-typescript` 7.13 calls the TypeScript compiler API, which TypeScript 7 no longer exposes, so `pnpm api` crashes; on 6 it runs, outside its declared `typescript ^5` peer range | 2: drop the `ignore` in `.github/dependabot.yml` and update once `openapi-typescript` supports TypeScript 7 |
| No merge queue | Minor | A pull request is tested on its own branch, not on top of the latest `main`, so two pull requests that pass alone can break `main` together | 2: turn on the merge queue in the `main` ruleset; both tiers already run on `merge_group` |
| Unit test coverage is about 9% of lines | Minor | Most screens are checked only by the end-to-end suite, which needs a running backend; the threshold in `vitest.config.ts` is a floor at today's figures, so it stops a drop but does not prove the screens | 3: unit tests for `src/core` and the features, raising the floor with each |
| `pnpm verify` leaves out the container image | Minor | It needs Docker, so it runs only in `ci-full` | 3: a script that builds the image and validates its Caddy configuration, as CI does |
| Dependabot does less than Renovate did: no lockfile maintenance, no updates of `.nvmrc` or of the `packageManager` pnpm version | Minor | Transitive dependencies, Node.js and pnpm are updated only by hand, a direct update or a security alert | 3: update Node.js and pnpm by hand |
| No release tags or release notes per version | Minor | Projects built on the template cannot pin or compare versions | 3: `v0.1.0` with its notes in `CHANGELOG.md` |
