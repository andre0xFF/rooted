# Rooted docs

- [Process](process.md): how a feature goes from spec to shipped.
- [Architecture](architecture.md): the system as built today.
- [Contributing](../CONTRIBUTING.md): how to contribute, and how to test the app on each platform.
- [Specs](specs/_template.md): one spec per feature: why, acceptance criteria and test ids; start from the template.
- [Design](design/0002-walking-skeleton.md): user flows, screens, states and accessibility notes for UI-heavy features. A technical spec next to it (`NNNN-name-tech.md`, for example [0002](design/0002-walking-skeleton-tech.md)) says how a feature is built.
- [Decisions](decisions.md): index of ADRs in [adr/](adr/0001-justfile-over-dagger.md).

`just docs-check` (part of `just ci`) keeps these honest: internal links must
resolve, every spec must list test ids, and every `shipped` spec's test ids
must exist in the test suite.
