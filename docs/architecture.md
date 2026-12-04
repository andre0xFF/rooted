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

## CI and branch protection

Ruleset `main-green`: PR required, squash-merge only, linear history, required check `ci`, branch
up to date before merge. See [ADR 0001](adr/0001-justfile-over-dagger.md).
