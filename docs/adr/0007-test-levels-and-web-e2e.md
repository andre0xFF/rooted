# 0007: Test levels, and end-to-end tests on the web bundle

Status: accepted

## Context

Every acceptance criterion maps to a test id (S4). Today the repo has only
component-style tests in jsdom. Some criteria need a real server and
database (sign-in limits, access control), and some need a real browser
(keyboard, back button, reload, window size). There is no Lynx host app and
no mobile device in CI.

## Options

- Only jsdom tests with a fake server.
- Add an api level (in-process HTTP, PGlite) and an e2e level with Playwright
  on the web bundle.
- Add device tests (Appium or similar) now.

## Decision

Four levels: unit, api, component, e2e. e2e uses Playwright with Chromium
against the built web bundle and a real server process on PGlite with the file
outbox. `just ci` installs Chromium through a `just` recipe, so the workflow
YAML stays logic-free. Device tests wait for the host app. The criteria map is
in the [technical spec](../design/0002-walking-skeleton-tech.md#9-test-levels-and-the-criteria-map).

## Consequences

- CI gets slower by the browser install and the e2e run (expected 2–3
  minutes).
- Native-only behaviour is checked by hand in Lynx Explorer before the spec is
  marked shipped, until device tests exist.
- `docs-check` must look for test ids in `server/`, `shared/` and `e2e/` too.
