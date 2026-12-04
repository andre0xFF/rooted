# 0003: Garden model (beds, care by bed, Today list, offline tasks)

Status: draft

Brief: `docs/briefs/0003-garden-model.md` · Stories and acceptance criteria:
`docs/briefs/0003-garden-model-stories.md` · Flows and screens:
`docs/design/0003-garden-model.md` (all three in PR #15; they become links
when it merges) · Technical spec:
[design/0003-garden-model-tech.md](../design/0003-garden-model-tech.md)

## Problem

Per-plant care apps give one reminder per plant and have no idea of place or
season. Rooted makes the bed the unit of care: a bed holds many plantings, and
care plans target a bed, a group or, as the exception, one planting. This spec
covers release 1 (R1, home growers). The model leaves room for release 2
(many gardens, sharing, clients); R2 gets its own spec.

## Acceptance criteria

The product criteria are in the stories file, with stable ids. Each id is also
its test id. This spec does not copy their text. The
[technical spec](../design/0003-garden-model-tech.md#test-levels-and-the-criteria-map)
names the test level for each one.

The technical spec adds these criteria for offline sync. They come from
[ADR 0009](../adr/0009-offline-task-actions-outbox.md) and
[ADR 0010](../adr/0010-concurrent-task-completion.md), which answers the
brief's question Q3:

- **SYNC-001** Order independence: for any set of actions on one task, every
  order of applying them gives the same state, resolution date and due date.
- **SYNC-002** Repeatable writes: sending the same offline record twice (same
  id) stores it once and changes nothing the second time.
- **SYNC-003** Done beats skipped: given a "skipped" and a "done" on one task,
  in either order, the task is done.
- **SYNC-004** Two people complete offline: given Ana's "done" at 08:10 and
  Rui's at 08:40, each with a note, after both sync the task is done on the
  date of 08:10, and the bed history shows both actions with person, time and
  note.
- **SYNC-005** One next task: when two devices close task `n` of an "every 3
  days" plan offline, after sync there is exactly one task `n + 1`, due 3 days
  after the earliest "done".
- **SYNC-006** Partial completion merge: a plant-only follow-up task stays open
  only for plantings that no counted "done" covers, and there is at most one
  per planting.
- **SYNC-007** Snooze and undo: the latest snooze sets the due date of an open
  task; a snooze on a closed task changes nothing; an undo removes only the
  undoing person's own action.
- **SYNC-008** Rejected write: when the server rejects a queued write, the
  client removes it from the outbox, reloads the garden, and shows "1 change
  couldn't be saved" with the reason. When the plan was deleted while the
  device was offline, the completion is still stored and no next task is made.
- **SYNC-009** Clock clamp: an `occurredAt` later than the time the server
  receives the write is stored as that time; one more than 30 days earlier is
  stored as 30 days before it.

## Design notes

Flows, screens, states and copy: `docs/design/0003-garden-model.md` (PR #15).
Components, data model, API, rules and test levels:
[design/0003-garden-model-tech.md](../design/0003-garden-model-tech.md).

## Test ids

Every id below must appear in a test name once this spec is `shipped`.

- Places: BED-001, BED-002, BED-003, BED-004, BED-005, BED-010, BED-011, BED-012, BED-020, BED-021, BED-022
- Plantings: PLT-001, PLT-002, PLT-003, PLT-004, PLT-010, PLT-011, PLT-012, PLT-013
- Groups: GRP-001, GRP-002, GRP-003, GRP-004, GRP-005
- Care plans: CARE-001, CARE-002, CARE-003, CARE-004, CARE-005, CARE-010, CARE-011, CARE-012
- Today: TODAY-001, TODAY-002, TODAY-003, TODAY-004, TODAY-005, TODAY-006, TODAY-010, TODAY-011, TODAY-012, TODAY-013
- Reminders: NOTIF-001, NOTIF-002, NOTIF-003, NOTIF-004
- Knowledge: KNOW-001, KNOW-002, KNOW-003, KNOW-004, KNOW-005
- History and harvests: HIST-001, HIST-002, HIST-003, HARV-001, HARV-002, HARV-003
- Offline: OFF-001, OFF-002, OFF-003, OFF-004
- Sync: SYNC-001, SYNC-002, SYNC-003, SYNC-004, SYNC-005, SYNC-006, SYNC-007, SYNC-008, SYNC-009
