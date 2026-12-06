# Architecture (as built)

## Stack

- [Lynx](https://lynxjs.org) with ReactLynx (React 19 API), TypeScript `strict`.
- Rspeedy (Rsbuild) as bundler; Rstest + Lynx testing-library for tests; ESLint + Prettier.
- npm with a committed `package-lock.json`. Toolchain pinned in `mise.toml` (Node, just).

## Layout

- `src/`: app code. `src/index.tsx` is the entry, `src/App.tsx` the root component.
- `src/__tests__/`: tests. Test names start with a spec test id.
- `lynx.config.ts`: declares two build environments, `web` (`dist/main.web.bundle`, rendered in browsers via Lynx web-core) and `lynx` (`dist/main.lynx.bundle`, consumed by Android and iOS hosts).
- `justfile`: the single entry point for all tasks. `scripts/docs-check.mjs` backs `just docs-check`.
- `.github/workflows/ci.yml`: one job named `ci` that runs `just ci`.

## Mobile builds

`just build-android` and `just build-ios` are **stubs** that fail on purpose. Native
builds need a Lynx host app plus the Android SDK / Xcode (macOS runner), which are not set up
yet. Today `just build-web` produces both the web and the Lynx bundles that a host app loads.
Follow-up: add a host app and wire these recipes, then add them to CI if hosted runners allow.

## Versioning

Defined in [ADR 0002](adr/0002-calver-and-build-number-versioning.md); spec in
[0003](specs/0003-versioning.md). Every build has a release version (`YYYY.M.N`
from a `vYYYY.M.N` tag on `HEAD`, else `dev`), a build number (`git rev-list --count HEAD`)
and a short SHA. `just version` prints them as `KEY=value` lines; `just release` tags
the clean, untagged `main` commit as the next release (it does not push; run
`git push origin <tag>` as a separate step). `package.json` `version` stays `0.0.0`.
CI checks out full history (`fetch-depth: 0`) so the count is right.

- **Web**: `lynx.config.ts` embeds the values as compile-time constants; `src/lib/version.ts` exposes them and `formatVersion()` renders `2026.12.0 (347, a1b2c3d)`.
- **Android** (not built yet): release version → `versionName`; build number → `versionCode`.
- **iOS** (not built yet): release version → `CFBundleShortVersionString`; build number → `CFBundleVersion`.

## CI and branch protection

Ruleset `main-green`: PR required, squash-merge only, linear history, required check `ci`, branch
up to date before merge. See [ADR 0001](adr/0001-justfile-over-dagger.md).

## Designed, not built yet

The walking skeleton (spec 0002) adds a server and real screens. Its design is
accepted but not built. Until it ships, the sections above describe the repo
as it is, and this section describes where it is going. Full detail:
[technical spec 0002](design/0002-walking-skeleton-tech.md).

- **Server:** one Node process (Hono) in `server/` serves the web host page,
  the bundles and a JSON API under `/api`. Data is in PostgreSQL, through plain
  SQL and SQL migrations. Tests use PGlite. See [ADR 0007](adr/0007-typescript-api-and-postgres.md).
- **Sign-in:** 6-digit emailed codes, server-side sessions for 30 days from
  last use; a cookie on web and a bearer token on native. Email goes through
  Postmark. See [ADR 0003](adr/0003-email-code-sign-in-and-sessions.md).
- **Data and access:** all data belongs to a garden; accounts get a role on a
  garden (`owner` only, in this slice). One `authorize` check per request;
  no access answers 404. See [ADR 0004](adr/0004-garden-membership-access-control.md).
- **Sync:** online only; the server is the single store; screens load when
  they open; creates use client-made ids so retries never duplicate. See
  [ADR 0005](adr/0005-online-only-sync-and-idempotent-saves.md).
- **Client:** shared rules in `shared/`; host ports for navigation, secure
  storage and window width; an in-app router; a web host page in `web/`;
  design tokens in `src/ui/tokens.ts`. See [ADR 0006](adr/0006-host-bridge-and-in-app-router.md).
- **Tests:** unit, api, component and e2e (Playwright on the web bundle). See
  [ADR 0012](adr/0012-test-strategy.md).
