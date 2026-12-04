# Feature lifecycle

Every change moves through the same stages. `main` is always green: the `ci`
check must pass and a PR is required, for everyone.

1. **Brief**: the problem, who it is for, and what success looks like. Lives in the issue.
2. **Spec**: copy [specs/_template.md](specs/_template.md) to `docs/specs/NNNN-name.md`. List acceptance criteria and the test ids that prove them.
3. **Design**: UI/UX and technical approach. Record significant choices as an ADR in `docs/adr/` and add it to [decisions.md](decisions.md).
4. **Build**: implement on a branch, tests carry the spec's test ids in their names (e.g. `APP-001 ...`). Run `just ci` locally.
5. **Verify**: open a PR using the template. Fill in the intent and the summary of changes, so a human can review without reading the diff. `ci` must be green. Squash-merge (auto-merge is enabled).
6. **Docs sync**: update [architecture.md](architecture.md) and the spec status in the same PR. The PR template asks whether docs were updated.

## Local commands

`just setup`, `just lint`, `just typecheck`, `just test`, `just build-web`, `just docs-check`, and `just ci` (all of them).
