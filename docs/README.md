# Rooted docs

- [Process](process.md): how a feature goes from brief to shipped.
- [Architecture](architecture.md): the system as built today.
- [Briefs](briefs/README.md): problem, personas, user stories and acceptance criteria per product area.
- [Specs](specs/_template.md): one spec per feature; start from the template.
- [Decisions](decisions.md): index of ADRs in [adr/](adr/0001-justfile-over-dagger.md).

`just docs-check` (part of `just ci`) keeps these honest: internal links must
resolve, and every spec must list test ids that exist in the test suite.
