# 0012: Test strategy: behaviour at the boundaries, few end-to-end tests

Status: accepted

## Context

Agents write almost all of Rooted's code and its tests, and no human reads the
source. A test is worth keeping only if it proves something a human cares
about, which is an acceptance criterion in a spec. Two failure modes are
common with agent-written tests:

- **Tests that mirror the code.** The same agent writes the code and a unit
  test that mocks every collaborator and asserts the calls it just wrote. The
  test passes whatever the behaviour is, and it breaks on every refactor.
- **Slow or flaky feedback.** An agent fixes what the test run tells it. A
  20-minute or flaky end-to-end suite makes it retry, guess, or weaken the test.

Rooted is one Lynx codebase with two bundles (`web` and `lynx`). There is no
Lynx host app and no device in CI yet. Today `just ci` runs lint, `tsc`
(strict), Rstest in jsdom with the Lynx testing library, the web and Lynx
builds, and `docs-check`, which checks that each `shipped` spec's test ids
appear in test names.

## Options

1. **Classic pyramid**: many unit tests per module, fewer integration tests,
   few end-to-end tests.
2. **End-to-end first**: drop unit tests; prove each criterion in a browser or
   on a device.
3. **Boundary-first ("trophy")**: static checks, a small set of pure-logic unit
   tests, most tests at component and API level through public boundaries with
   fakes only at ports, and a thin end-to-end layer.

## Decision

Option 3. The test levels, roughly from most to fewest tests:

| Level         | Proves                                                                                                          | Fakes allowed                                       | Runner                           |
| ------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------- |
| **static**    | Types, lint, formatting, builds. No test ids.                                                                   | n/a                                                 | `tsc`, ESLint, Prettier, Rspeedy |
| **component** | A screen's behaviour as the user sees it: copy, states, validation, focus, layout breakpoints                   | Only ports: API client, clock, host bridge, storage | Rstest + Lynx testing library    |
| **api**       | A server use case through HTTP with real SQL                                                                    | Only ports outside the process: clock, email outbox | Rstest, in-memory database       |
| **unit**      | Pure domain rules with many cases: field rules, sorting, dates, state machines, contrast of design tokens       | None (pure functions need none)                     | Rstest                           |
| **e2e**       | Journeys that cross the client and the server, and browser-only behaviour (reload, back, keyboard, window size) | Only the email outbox                               | Playwright on the web bundle     |
| **manual**    | Behaviour only a device shows (screen readers, system text size, touch) until device tests exist                | n/a                                                 | Lynx Explorer checklist          |

Rules:

1. **Every test proves a criterion.** Its name starts with the criterion id and
   its level, for example `WS-04 api: wrong, expired, used and old codes get the
same error`. The criterion id is the test id; specs do not invent a second
   id. A regression test for a bug uses the issue id (for example `AXFF-175`)
   until the matching spec gets a criterion. A regression id is not listed
   under a spec's "Test ids", so `docs-check` does not check it.
2. **Test through the public boundary.** Component tests render a screen and
   act like a user. API tests send HTTP requests. Do not test private
   functions, and do not mock modules inside the app. Fakes stand in only for
   ports: the app's edges to the network, clock, storage and native host.
3. **Unit tests are for pure rules only.** Keep them where one rule has many
   cases (a table of inputs and outputs). Drop unit tests that mock
   collaborators or assert call order.
4. **Choose the lowest level that can prove the criterion.** Use e2e only when
   no lower level can, and keep each e2e test to one journey. Target: the full
   `just ci` stays under 5 minutes.
5. **A criterion can have tests at more than one level**, each with the same id.
   The spec's "Test ids" list gives the level or levels for each id, for
   example `- WS-04: api, component`.
6. **Assert what the spec says.** Copy text, counts and order in the assertion
   come from the criterion, not from the code.
7. **No flaky tests on `main`.** A flaky test is fixed or deleted in the next
   PR; it is not retried in CI. Time, ids and network go through fakes so tests
   are deterministic.

Dropped: snapshot tests (agents update snapshots instead of reading them),
mock-heavy unit tests, coverage-percentage gates (criteria coverage through
`docs-check` replaces them), and visual-regression tests (no stable baseline
until the design system exists).

Not yet: device tests on Android and iOS. They come after the host app, as a
small smoke set that runs outside the per-PR `ci` check.

## Consequences

- The review checks each criterion's test: right level, the assertion matches
  the criterion text, and the test would fail if the behaviour were removed.
  This replaces a coverage number.
- `docs-check` must find test ids in every test location (`src/`, and later
  `server/`, `shared/` and `e2e/`). A follow-up should also fail a test whose
  name does not start with a known id.
- e2e adds a browser install and a server start to `just ci`. The first feature
  that needs e2e adds the `just` recipe.
- Native-only criteria are checked by hand before a spec is set to `shipped`,
  until device tests exist. The technical spec marks them `manual`.
- We may later add mutation testing on the pure rules, if reviews find tests
  that pass with the behaviour removed. Not now: the cost is high and there is
  little domain code yet.
