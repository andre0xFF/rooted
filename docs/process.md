# Feature lifecycle

Every change moves through the same stages. `main` is always green: the `ci`
check must pass and a PR is required, for everyone.

1. **Spec**: copy [specs/_template.md](specs/_template.md) to `docs/specs/NNNN-name.md`. The spec opens with **Why** (problem, who it is for, success measures, non-goals, product decisions), then lists acceptance criteria and the test ids that prove them. There is no separate brief. Small changes keep the why in the issue. Status starts as `draft`; `just docs-check` requires the test ids to exist in tests only once the spec is `shipped`.
2. **Design** (only for UI-heavy features): UI/UX in `docs/design/NNNN-name.md` (flows, screens, states, accessibility). It does not cover the technical approach, and the spec wins on conflict.
3. **Build**: implement on a branch, tests carry the spec's test ids in their names (e.g. `APP-001 ...`). Run `just ci` locally.
4. **Verify**: open a PR using the template. Fill in the intent and the summary of changes, so a human can review without reading the diff. `ci` must be green. Squash-merge (auto-merge is enabled).
5. **Docs sync**: update [architecture.md](architecture.md) and set the spec status to `shipped` in the same PR. The PR template asks whether docs were updated.

## Where a decision goes

- **Product or scope choice** (who, what is in or out, how it behaves): the spec's _Product decisions_.
- **Technical choice that constrains future work** (tools, structure, data, protocols): an ADR in `docs/adr/`, added to [decisions.md](decisions.md), written when the choice is made.
- **How a feature will be built** (components, data model, API, the test level per criterion): a technical spec `docs/design/NNNN-name-tech.md`, written after the spec. Its significant choices are ADRs.
- **How the system is built now**: [architecture.md](architecture.md), updated at docs sync.

## Tests

See [ADR 0012](adr/0012-test-strategy.md). In short:

- Each acceptance criterion id is also its test id. Every test name starts with that id and its level, for example `WS-04 api: ...`. The spec's "Test ids" list names the level or levels per id.
- Test through public boundaries (a rendered screen, an HTTP request). Fake only the ports: network, clock, storage, native host.
- Use the lowest level that proves the criterion: unit (pure rules), component, api, then e2e. Native-only behaviour is a manual check until device tests exist.
- No snapshot tests, no mock-heavy unit tests, no coverage-percentage gate, no flaky tests on `main`.

## Local commands

`just setup`, `just lint`, `just typecheck`, `just test`, `just build-web`, `just docs-check`, `just version` (release version, build number, short SHA), `just release` (tag `main` as the next `vYYYY.M.N`), and `just ci` (runs every check except `version` and `release`).
