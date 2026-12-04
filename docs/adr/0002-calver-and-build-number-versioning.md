# 0002: Calendar versions for releases, commit-count build numbers for every build

Status: accepted

## Context

Rooted is one Lynx codebase that ships to the web, Android and iOS. `main` is
linear: every change lands as one squash-merged PR, and most PRs come from
agents. Several PRs can merge in a day.

The stores constrain version identifiers:

- **iOS**: `CFBundleShortVersionString` (the version users see) must be up to
  three dot-separated non-negative integers and must increase between App Store
  releases. `CFBundleVersion` (the build) must increase for each upload of the
  same version.
- **Android**: `versionCode` must be a positive integer, at most 2,100,000,000,
  that increases for every upload. `versionName` is free text that users see.

Semantic versioning (`MAJOR.MINOR.PATCH`) is a compatibility contract for code
that other code depends on. Rooted is an end-user app: nothing depends on its
version number, so "breaking change" has no consumer. Semver also needs a
judgment on every change (major, minor or patch). Agents make that judgment
inconsistently, and tools that derive it from commit messages (for example
semantic-release with Conventional Commits) make the PR title a release
control.

## Options

| Option                                                 | Fits store rules                             | Needs a per-change judgment | Orderable | Verdict                                                            |
| ------------------------------------------------------ | -------------------------------------------- | --------------------------- | --------- | ------------------------------------------------------------------ |
| Semver, set by hand                                    | yes                                          | yes                         | yes       | rejected: no consumer for its contract                             |
| Semver from commit messages (semantic-release)         | yes                                          | yes, through PR titles      | yes       | rejected: same, plus fragile titles                                |
| Commit SHA only                                        | no (not an integer, not ordered)             | no                          | no        | rejected as the version; kept as metadata                          |
| Build number only (CI run number)                      | yes                                          | no                          | yes       | rejected: resets if the workflow changes; not reproducible locally |
| Build number only (commit count on `main`)             | yes                                          | no                          | yes       | used for the build, but users get no readable release name         |
| Continuous release, tag every merge                    | web yes; stores no (review, release cadence) | no                          | yes       | rejected for mobile; web may do this later                         |
| **CalVer release + commit-count build + SHA (chosen)** | yes                                          | no                          | yes       | **chosen**                                                         |

## Decision

Every build has three identifiers. All of them come from git, so the same
commit gives the same values on a laptop and in CI.

1. **Release version** `YYYY.M.N`, for example `2026.12.0`. `YYYY` and `M` are
   the UTC year and month of the release, with no leading zeros. `N` starts at 0
   and counts releases in that month. A release is a git tag `vYYYY.M.N` on a
   commit on `main`. Users see this as the iOS `CFBundleShortVersionString`, the
   Android `versionName` and the web "About" version.
2. **Build number**: `git rev-list --count HEAD` on `main`. Because `main` is
   linear and squash-merged, this number increases by one per merged PR and
   never goes backwards. It is the iOS `CFBundleVersion` and the Android
   `versionCode`.
3. **Commit SHA** (short): build metadata for support and traceability. It is
   shown next to the version, for example `2026.12.0 (347, a1b2c3d)`.

A build from a commit without a release tag uses `dev` as its release version
(for example `dev (348, e4f5a6b)`). Only tagged commits go to the stores.

Release notes for a tag are the squash-merge PR titles since the previous tag.

If Rooted later publishes something other code depends on (a public API or an
SDK), that component gets its own semver version. This ADR does not cover it.

## Consequences

- Nobody, agent or human, decides a version bump. Cutting a release is one
  action: tag a green commit on `main`.
- The version tells users and support how old a build is. It does not say
  whether a release has big changes. Release notes do that.
- CI must check out full history (`fetch-depth: 0`) so the commit count is
  correct. A history rewrite on `main` would break the build number, which is
  one more reason never to rewrite `main`.
- The commit-count build number stays far below Android's 2,100,000,000
  limit.
- Follow-up work (Build stage): a `just version` recipe that prints the three
  identifiers, wiring them into the web, Android and iOS builds, a `just
release` recipe that creates the tag, `fetch-depth: 0` in `ci.yml`, and
  setting `package.json` `version` to `0.0.0` so nobody reads it as the app
  version.
