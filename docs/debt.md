# Known debt

Limits and shortcuts the template still carries, each with the reason and the phase that removes it. A pull request that adds one records it here; a pull request that touches one fixes it when that is cheap.

An entry is **critical** when it can break a security guarantee, leak a secret or corrupt data; **blocking** when it stops changes from being checked or merged; everything else is **minor**. Critical entries come first, and no phase closes with one open.

The phases are those of making the four boilerplates public: **public** (the repository is made public and its settings applied), **2** (CI in tiers like [adkos](https://github.com/adkosdev/adkos): `ci-fast`, `ci-full`, `nightly`, merge queue, one local command per tier, coverage) and **3** (release tags and the remaining quality tools).

| Debt | Class | Why | Phase |
|------|-------|-----|-------|
| `main` is not protected, and secret scanning and push protection are off | Critical | GitHub offers them to private repositories only on paid plans, so a direct or force push to `main`, or a pushed secret, is not stopped | public: protect `main` (pull requests only, required checks, linear history, no force push or deletion) and turn both on |
| Private vulnerability reporting is off | Critical | `SECURITY.md` asks for reports through the Security tab, which offers them only once it is on | public: turn it on |
| `main` is not the default branch | Blocking | Dependabot, the issue forms and scheduled workflows read only the default branch, so they do not run | public: make `main` the default branch |
| CI runs every job on every push to any branch, in one tier, with no merge queue | Minor | Slow feedback on pull requests, no nightly run, and a pull request is not tested on top of the latest `main` before it merges | 2 |
| No coverage threshold | Minor | A change can drop tests without failing CI | 2 |
| No single local command reproduces CI | Minor | Each job's steps must be run by hand (`pnpm check && pnpm build` covers the `check` job only) | 2 |
| Dependabot does less than Renovate did: no lockfile maintenance, no updates of `.nvmrc` or of the `packageManager` pnpm version, and its support for pnpm 12 lockfiles is unconfirmed | Minor | Transitive dependencies, Node.js and pnpm are updated only by hand, a direct update or a security alert | 3: check Dependabot's first pnpm pull requests; update Node.js and pnpm by hand until then |
| No release tags or release notes per version | Minor | Projects built on the template cannot pin or compare versions | 3: `v0.1.0` with its notes in `CHANGELOG.md` |
