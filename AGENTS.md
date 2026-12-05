# AGENTS.md

Notes for AI coding agents (and humans) working in this repository.

## Project

MeditateIt is a local-first meditation soundscape PWA: Vite + React +
TypeScript, with a Web Audio engine in `src/audio`. It is deployed to GitHub
Pages at `/MeditateIt/`. There is no backend; all user data lives in
`localStorage`.

## Commands

- `npm ci` installs dependencies.
- `npm run dev` starts the dev server.
- `npm run lint` runs oxlint.
- `npm test` runs the `*.check.ts` checks through `scripts/run-checks.ts`.
- `npm run build` type-checks (`tsc -b`) and builds to `dist/`. Set
  `PAGES_BASE=/MeditateIt/` to build for GitHub Pages.

Run lint, test and build before opening a pull request. CI runs the same
three steps on every pull request, and the Pages workflow runs them again
before deploying `main`.

## Conventions

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/)
  (`feat(scope): …`, `fix(scope): …`, `docs: …`, `chore: …`).
- Every user-facing string goes through the i18n catalogs in `src/i18n`, with
  entries for all five locales (en, es, ca, fr, pt).
- Keep copy in listening and wellness language. MeditateIt is not a medical
  device: no treatment or clinical claims.
- No trackers, third-party requests or remote fonts; keep the CSP checkable.

## Releases

Every release gets all three of these, with no exceptions:

1. **A SemVer bump** of `version` in `package.json` (and `package-lock.json`
   via `npm version --no-git-tag-version <x.y.z>`).
   - MAJOR for breaking changes to stored data, backups or URLs.
   - MINOR for new features.
   - PATCH for fixes only.
2. **A CHANGELOG.md entry** in [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
   style: `## [X.Y.Z] — YYYY-MM-DD` with `Added` / `Changed` / `Fixed` /
   `Removed` / `Security` sections, written for users, plus a compare link at
   the bottom of the file. Collect unreleased work under `## [Unreleased]`.
3. **An annotated git tag** `vX.Y.Z` on the release commit on `main`, matching
   `package.json` and the changelog:

   ```sh
   git tag -a vX.Y.Z <release-commit> -m "MeditateIt X.Y.Z" -m "<one-line summary>"
   git push origin vX.Y.Z
   ```

   Never use lightweight tags, never leave a released version untagged, and
   never move or delete a published tag without the maintainer's approval.

If a release is merged through a pull request, tag the merge (or squash)
commit on `main` once it lands, not the branch commit.
