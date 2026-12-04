# 0003: Versioning (CalVer release, commit-count build, short SHA)

Status: shipped

Decision: [ADR 0002](../adr/0002-calver-and-build-number-versioning.md)

## Why

### Problem

Every build needs a release version, a build number and a commit SHA, all derived
from git, with no per-change decision. Today nothing prints them, nothing creates
the release tag, and the app cannot show them.

### Personas

Maintainers and release agents (cut releases); support (reads the version a user reports).

### Success measures

One command prints the identifiers, one command cuts a release, and the web build
carries the same values with no manual step.

### Non-goals

Store uploads, release notes generation, native host apps.

### Product decisions

- Versions are CalVer `YYYY.M.N` (UTC), builds are commit counts, shown as `2026.12.0 (347, a1b2c3d)` or `dev (348, e4f5a6b)`.
- A release is only cut from the commit that is `origin/main`.

## Acceptance criteria

- VER-001: on an untagged commit, `just version` gives release version `dev`, the commit count and the short SHA.
- VER-002: on a commit tagged `v2026.12.0`, the release version is `2026.12.0`.
- VER-003: `just release` creates `vYYYY.M.0` for the first release in a month (UTC), `vYYYY.M.1` for the second, and one above the highest existing number when there are gaps.
- VER-004: `just release` refuses on a dirty tree, off `main`, when `HEAD` is not `origin/main`, or on an already tagged commit.
- VER-005: the web build defines the three values from git for the app, which formats them as `2026.12.0 (347, a1b2c3d)`.

## Design notes

- `scripts/version.mjs` backs both recipes. `just version` prints `VERSION=`, `BUILD=` and `SHA=` lines.
- `lynx.config.ts` embeds `versionDefines()` as `__ROOTED_VERSION__`, `__ROOTED_BUILD__` and `__ROOTED_SHA__`; `src/lib/version.ts` reads them. App tests use fixed stand-ins from `rstest.config.ts`.
- Tests run the script in a temporary git repository and fake `origin/main` with a local ref, so they need no network.
- Run `git fetch --tags origin` before `just release` so tag numbers and `origin/main` are current.

## Test ids

- VER-001: unit
- VER-002: unit
- VER-003: unit
- VER-004: unit
- VER-005: unit
