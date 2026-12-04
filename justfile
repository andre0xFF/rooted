# Rooted task runner. CI only ever calls `just ci`.
set shell := ["bash", "-euo", "pipefail", "-c"]

# List all available recipes.
default:
    @just --list

# Install dependencies exactly as locked.
setup:
    npm ci

# Run ESLint and check formatting with Prettier.
lint:
    npm run lint
    npx prettier --check .

# Type-check the project with tsc.
typecheck:
    npx tsc -b

# Run the test suite.
test:
    npm test

# Builds both the `web` and `lynx` (Android/iOS bundle) environments.
build-web:
    npm run build

# Print the release version (or `dev`), build number and short SHA of HEAD.
version:
    @node scripts/version.mjs version

# Tag the current main commit as the next vYYYY.M.N release (does not push).
release:
    @node scripts/version.mjs release

# Validates internal doc links and that every spec's test ids exist in tests.
docs-check:
    node scripts/docs-check.mjs

# Follow-up: needs Android SDK + a Lynx host app; not runnable on hosted runners yet.
build-android:
    @echo "build-android is a stub: see docs/architecture.md#mobile-builds" >&2
    @exit 1

# Follow-up: needs macOS + Xcode + a Lynx host app; not wired up yet.
build-ios:
    @echo "build-ios is a stub: see docs/architecture.md#mobile-builds" >&2
    @exit 1

# Everything the `ci` check runs.
ci: lint typecheck test build-web docs-check
