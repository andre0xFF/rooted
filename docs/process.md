# Feature lifecycle

Every change moves through the same stages. `main` is always green: the `ci`
check must pass and a PR is required, for everyone.

1. **Brief**: the problem, who it is for, and what success looks like. Small changes keep it in the issue; features write `docs/briefs/NNNN-name.md` (same number as the spec).
2. **Spec**: copy [specs/_template.md](specs/_template.md) to `docs/specs/NNNN-name.md`. List acceptance criteria and the test ids that prove them. Status starts as `draft`; `just docs-check` requires the test ids to exist in tests only once the spec is `shipped`.
3. **Design**: UI/UX in `docs/design/NNNN-name.md` (flows, screens, states, accessibility) and the technical approach. Record significant choices as an ADR in `docs/adr/` and add it to [decisions.md](decisions.md).
4. **Build**: implement on a branch, tests carry the spec's test ids in their names (e.g. `APP-001 ...`). Run `just ci` locally.
5. **Verify**: open a PR using the template. Fill in the intent and the summary of changes, so a human can review without reading the diff. `ci` must be green. Squash-merge (auto-merge is enabled).
6. **Docs sync**: update [architecture.md](architecture.md) and set the spec status to `shipped` in the same PR. The PR template asks whether docs were updated.

## Local commands

`just setup`, `just lint`, `just typecheck`, `just test`, `just build-web`, `just docs-check`, `just version` (release version, build number, short SHA), `just release` (tag `main` as the next `vYYYY.M.N`), and `just ci` (all but the last two).
