# 0003: Versioning (CalVer release, commit-count build, short SHA)

Status: shipped

Decision: [ADR 0002](../adr/0002-calver-and-build-number-versioning.md)

## Problem

Every build needs a release version, a build number and a commit SHA, all derived
from git, with no per-change decision. `just version` reads them, `just release`
creates the release tag, and the web build embeds them.

## Acceptance criteria

- VER-001: on an untagged commit, `just version` gives release version `dev`, the commit count and the short SHA.
- VER-002: on a commit tagged `v2026.12.0`, the release version is `2026.12.0`.
- VER-003: `just release` creates `vYYYY.M.0` for the first release in a month (UTC) and `vYYYY.M.1` for the second.
- VER-004: `just release` refuses on a dirty tree, off `main`, or on an already tagged commit.
- VER-005: the web build exposes the three values to the app, shown as `2026.12.0 (347, a1b2c3d)` or `dev (348, e4f5a6b)`.

## Design notes

- `scripts/version.mjs` backs both recipes. `just version` prints `VERSION=`, `BUILD=` and `SHA=` lines.
- `lynx.config.ts` embeds the values as `__ROOTED_VERSION__`, `__ROOTED_BUILD__` and `__ROOTED_SHA__`; `src/lib/version.ts` reads them. Tests use fixed stand-ins from `rstest.config.ts`.
- Tests VER-001 to VER-004 run the script in a temporary git repository, without network access.
- Out of scope: store uploads, release notes, native host apps.

## Test ids

- VER-001
- VER-002
- VER-003
- VER-004
- VER-005
