# Rooted docs

- [Process](process.md): how a feature goes from brief to shipped.
- [Architecture](architecture.md): the system as built today.
- [Contributing](../CONTRIBUTING.md): how to contribute, and how to test the app on each platform.
- [Briefs](briefs/0002-walking-skeleton.md): problem, personas, success measures and non-goals for a feature.
- [Specs](specs/_template.md): one spec per feature; start from the template.
- [Design](design/0002-walking-skeleton.md): user flows, screens, states and accessibility notes per feature, and the [technical spec](design/0002-walking-skeleton-tech.md) that says how it is built.
- [Decisions](decisions.md): index of ADRs in [adr/](adr/0001-justfile-over-dagger.md).

`just docs-check` (part of `just ci`) keeps these honest: internal links must
resolve, every spec must list test ids, and every `shipped` spec's test ids
must exist in the test suite.
