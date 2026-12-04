# Briefs

A brief frames a product area before specs are written: problem, personas,
success measures, non-goals and open questions. Each brief has three files:

- `NNNN-name.md`: the brief.
- `NNNN-name-stories.md`: user stories with acceptance criteria. Each criterion
  has a stable id that becomes a test id when a spec in `docs/specs/` covers it.
- `NNNN-name-flows.md`: user flows, screens, states and accessibility notes.

Briefs are not checked for test ids; specs are. A brief can feed several specs.

| Brief                        | Title                                     | Status |
| ---------------------------- | ----------------------------------------- | ------ |
| [0002](0002-garden-model.md) | Garden model: plots, beds and care by bed | draft  |
