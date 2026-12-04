# 0003: Garden model: beds, care by bed, Today list, offline tasks

Status: draft

Brief, stories and flows: [PR #15](https://github.com/andre0xFF/rooted/pull/15)
(`docs/briefs/0002-garden-model*.md` on that branch). Decisions:
[ADR 0002](../adr/0002-garden-is-the-unit-of-access.md),
[ADR 0003](../adr/0003-offline-command-outbox.md),
[ADR 0004](../adr/0004-concurrent-task-completion.md),
[ADR 0005](../adr/0005-plant-knowledge-dataset.md).
Builds on [spec 0002](0002-walking-skeleton.md) (accounts, gardens, plantings).

## Problem

Per-plant care apps give one reminder per plant and have no idea of place or
season. Rooted makes the bed the unit of care: a bed holds many plantings, and
care plans target a bed, a group or (as the exception) one planting. This spec
is the technical design for R1 (home growers). The model also supports R2
(sites, teams, clients) without change; R2 behaviour gets its own spec.

## Acceptance criteria

The product criteria are in the stories file of the brief, with stable ids
(`BED-`, `PLT-`, `GRP-`, `CARE-`, `TODAY-`, `NOTIF-`, `KNOW-`, `HIST-`,
`HARV-`, `OFF-`). Each id is also its test id. This spec does not copy their
text; the [test map](#test-map) says how each one is proven.

This spec adds technical criteria for offline sync. They come from ADR 0003
and ADR 0004 and answer the brief's question Q3:

- **SYNC-001** Order independence: for any set of actions on one task, every
  order of applying them gives the same state, resolution date and due date.
- **SYNC-002** Idempotency: a command with a `commandId` that was already
  applied changes nothing and returns the first result, on the server and in
  the client's local apply.
- **SYNC-003** Done beats skipped: given a "skipped" and a "done" on one task,
  in either order, the task is done.
- **SYNC-004** Two people complete offline: given Ana's "done" at 08:10 and
  Rui's at 08:40 with notes, after both sync the task is done on 08:10's date,
  and the bed history shows both actions with person, time and note.
- **SYNC-005** One next task: when two devices close occurrence `n` of an
  "every 3 days" plan offline, after sync there is exactly one task `n + 1`,
  due 3 days after the earliest "done".
- **SYNC-006** Partial completion merge: a plant-only follow-up task stays open
  only for plantings that no counted "done" covers, and there is at most one
  per planting.
- **SYNC-007** Snooze and undo: the latest snooze sets the due date of an open
  task; a snooze on a closed task changes nothing; an undo removes only the
  undoing person's own action.
- **SYNC-008** Rejected command: when the server rejects a queued command, the
  client removes it from the outbox, reloads the garden, and shows "1 change
  couldn't be saved" with the reason. When the plan was deleted while the
  device was offline, the completion is still stored and no next task is made.
- **SYNC-009** Clock clamp: an `occurredAt` later than the server receipt time
  is stored as the receipt time; one more than 30 days earlier is stored as 30
  days before receipt.

## Design notes

### Components

The code follows ports and adapters. The domain core has no I/O, so it is
tested fast and the server can run the same rules (ADR 0003).

```mermaid
flowchart LR
  UI[UI: ReactLynx screens] --> APP[Application services<br/>queries + command dispatch]
  APP --> DOM[Domain core<br/>model, schedule, rollup,<br/>resolveTask, policy, windows]
  APP --> LS[(LocalStore port<br/>cache + outbox)]
  APP --> API[SyncApi port]
  APP --> N[Notifier port]
  APP --> K[KnowledgeSource port]
  APP --> CL[ClimateSource port]
  APP --> GEO[Geocoder port]
  APP --> PH[PhotoStore port]
  LS -.adapters.- LSA[IndexedDB / native store / in-memory]
  API -.adapters.- APIA[HTTP client / fake]
  N -.adapters.- NA[local notifications / fake]
```

| Module                 | Responsibility                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/domain/model`     | Entity types and field validation. Returns typed errors (`{ field, code }`); the UI maps codes to copy. |
| `src/domain/commands`  | One pure `apply(state, command)` per command type, with `offlineAllowed`.                               |
| `src/domain/schedule`  | Next occurrence and due dates for care plans, pause and snooze.                                         |
| `src/domain/tasks`     | `resolveTask(actions)` and follow-up tasks (ADR 0004).                                                  |
| `src/domain/rollup`    | Today, Tomorrow and This week rows from open tasks.                                                     |
| `src/domain/policy`    | Role × action → allowed (ADR 0002). R1: owner only.                                                     |
| `src/domain/knowledge` | Window dates for a climate, care suggestions, "plant here now" ranking.                                 |
| `src/app`              | Queries for screens, command dispatch, outbox sender, change puller, digest scheduler.                  |
| `src/adapters/*`       | One folder per port adapter.                                                                            |

The server stack is set by the walking-skeleton technical spec. It must apply
commands through `src/domain/commands` and keep the idempotency and change
sequence rules of ADR 0003.

### Data model

Every record has `id` (UUIDv7 unless stated) and `gardenId` (ADR 0002).
Dates without a time are calendar dates in the garden's time zone.

| Entity          | Fields                                                                                                                                                                                         | Notes                                                                           |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `Garden`        | name, location? (lat, lng, place name), timeZone, climateOverride? (lastFrost, firstFrost), visibility; R2: client? (name, phone, email)                                                       | From spec 0002. R1 user has one; the UI hides the level (A4).                   |
| `Role`          | accountId, role (owner, editor, viewer)                                                                                                                                                        | Key: gardenId + accountId. R1 has only owner.                                   |
| `Area`          | name                                                                                                                                                                                           | The brief's "plot". Optional. Name unique per garden, ignoring case.            |
| `Bed`           | areaId?, name, type?, size? (length × width, or container count), sun?, archivedAt?                                                                                                            | Spec 0002's "plot". Name unique per area, or per garden without area (BED-004). |
| `Planting`      | bedId, plantId? or customName, variety?, count? or areaM2?, stage, startedOn, finishedOn?                                                                                                      | Stages per PLT-010.                                                             |
| `PlantingEvent` | plantingId, kind (stage, moved), from, to, on                                                                                                                                                  | Feeds history (PLT-011, PLT-013).                                               |
| `Group`         | name; members: list of { kind: bed or planting, id }                                                                                                                                           | Members in the same garden only.                                                |
| `CarePlan`      | target { kind: bed, group or planting; id }, action, customLabel?, repeat (everyNDays n, weekdays [..], once), startOn, note?, pausedUntil? or pausedIndefinitely, deletedAt?; R2: assigneeId? | `suggested: true` while it is an unaccepted suggestion (CARE-002).              |
| `Task`          | source (plan + n, oneOff, or followUp parent + planting), target, action, dueOn, snoozedTo?; R2: assigneeId?                                                                                   | Ids per ADR 0004. State is derived from actions.                                |
| `TaskAction`    | taskId, kind (done, skipped, snoozed, undo), accountId, occurredAt, coveredPlantingIds?, snoozeTo?, undoes?, note?, photoId?                                                                   | Append only.                                                                    |
| `Harvest`       | plantingId, on, amount, unit (kg, g, count, bunch), note?, accountId                                                                                                                           | HARV-001.                                                                       |
| `Note`          | target (bed or planting), text, photoId?, on, accountId; R2: internal                                                                                                                          | History entries.                                                                |

History (HIST-001) is a query, not a table: planting events, plantings with
start and end, task actions, notes, photos and harvests of a bed, newest first.
Archive and finish only set a date; nothing is deleted (HIST-003).

### Scheduling rules

- A plan has at most one open task. Overdue care is one row with "n days
  overdue" (TODAY-003), not a backlog of rows.
- `everyNDays`: task 1 is due on `startOn`. Task `n + 1` is due on the
  resolution date of task `n` plus N days, for done and skipped alike
  (CARE-010, CARE-012).
- `weekdays`: task `n + 1` is due on the first chosen weekday after the later
  of the resolution date and the due date of task `n`.
- `once`: no next task.
- Snooze sets `snoozedTo` on the task only (CARE-011). The effective due date is
  `snoozedTo` or `dueOn`.
- Pause: no task is made while paused, and the open task is hidden. On resume
  the open task is due on the later of its due date and the resume date
  (CARE-005).
- A planting that finishes stops plans that target only it; it leaves bed and
  group counts (PLT-012). Archiving a bed stops plans that target it (BED-021).
- Tomorrow and This week (TODAY-005) show the open task when it falls in range,
  plus projected next tasks that assume completion on the due date. Projected
  tasks are computed, not stored.

### Today rollup

`rollup(openTasks, garden, today)` returns rows for tasks with effective due
date on or before today, grouped by action and then by target. Overdue rows
come first (TODAY-003). A bed or group task is one row; its coverage count is
the number of active plantings in the target (for a group: the union of the
member beds' plantings and the member plantings, with no planting counted
twice) (TODAY-002). Suggested plans are per bed (CARE-002), so 4 beds with 20
plantings give at most 4 watering rows plus plant-only rows (TODAY-004).

### Care suggestions and knowledge

- CARE-002: when a bed with library plantings has no watering plan, suggest
  one with the shortest default interval among those plantings for their
  stage.
- CARE-003: water needs are ordered low < medium < high. When the bed's
  plantings include both low and high, show "Mixed water needs" and name them.
- KNOW-002 and KNOW-004 use `windowDates` with the garden climate (ADR 0005).
  KNOW-004 lists plants whose window contains today, with plants of a family
  other than the bed's last finished planting first.
- BED-003: the location comes from the `Geocoder` port (place search) or the
  device location. Without a location, windows show as relative text and the
  banner shows.

### Reminders

R1 schedules the daily digest as a local notification on the device, from the
local data (NOTIF-001 to NOTIF-004). It works offline and needs no push
server. The digest is rescheduled after every sync and every task action.
Trade-off: an account with two phones gets two digests, and an R2 assignment
made while a device is offline is not in its digest. R2 can move the digest to
server push if that matters. The `Notifier` adapter for Android and iOS needs
the Lynx host app, like the native store (ADR 0003).

### Commands and errors

Command types: `CreateArea`, `RenameArea`, `DeleteArea`, `CreateBed`,
`UpdateBed`, `MoveBed`, `ArchiveBed`, `DeleteBed`, `AddPlantings` (several in
one command, PLT-001), `UpdatePlanting`, `SetStage`, `MovePlanting`,
`CreateGroup`, `UpdateGroup`, `DeleteGroup`, `CreateCarePlan`,
`UpdateCarePlan`, `PauseCarePlan`, `DeleteCarePlan`, and the offline set from
ADR 0003 (`CompleteTask`, `SkipTask`, `SnoozeTask`, `UndoTaskAction`,
`AddNote`, `LogHarvest`).

| Error             | When                              | Client behaviour                                                         |
| ----------------- | --------------------------------- | ------------------------------------------------------------------------ |
| `invalid`         | A field breaks its rule           | Inline field error; nothing saved (as WS-32).                            |
| `nameTaken`       | Duplicate bed, area or group name | Inline field error (BED-004).                                            |
| `notFound`        | Target was deleted                | Reload; notice if from the outbox (SYNC-008).                            |
| `forbidden`       | Role does not allow the action    | Notice; reload roles. Same text as `notFound` for other gardens (WS-48). |
| `needsConnection` | Online-only command while offline | Action disabled with "Needs a connection" (OFF-004).                     |
| network error     | Online-only command fails         | Form stays open with values (WS-44).                                     |

### Testing approach

- **D, domain:** Rstest unit tests on `src/domain`. No adapters. Fixture
  gardens in `src/domain/__fixtures__` (one is the 4 beds and 20 plantings
  garden for TODAY-004). SYNC-001 runs every order of a set of up to 5
  actions.
- **C, component:** Lynx testing-library on screens, with the in-memory
  `LocalStore`, a fake `SyncApi` and fake `Notifier`, `Clock` and
  `KnowledgeSource`.
- **I, integration:** the application layer with the in-memory store and a fake
  server that uses the domain core, which can go offline and back online, and
  can run two clients.
- Each test name starts with its id, for example `TODAY-004 rolls up ...`.
- `LocalStore` adapters share one contract test suite.

### Test map

| Ids                                              | Level | Proven by                                                                   |
| ------------------------------------------------ | ----- | --------------------------------------------------------------------------- |
| BED-001, BED-005, BED-011, BED-012               | C     | Garden screen states and cards with fixture data.                           |
| BED-002, BED-004                                 | D, C  | Bed validation in `model`; inline errors on the bed form.                   |
| BED-003                                          | C     | Location prompt once; skip shows banner on a plant page.                    |
| BED-010                                          | D     | `MoveBed` keeps plantings, plans and history.                               |
| BED-020, BED-021, BED-022                        | D, C  | `ArchiveBed` guard and effects; confirm dialogs with counts.                |
| PLT-001, PLT-002, PLT-003                        | C     | Plant search multi-select, defaults, custom plant label.                    |
| PLT-004                                          | C     | Counts user events from bed screen to saved 6 plantings.                    |
| PLT-010, PLT-011, PLT-012, PLT-013               | D     | `SetStage` and `MovePlanting` effects, plan stop, history events.           |
| GRP-001, GRP-002, GRP-005                        | D     | Group commands and membership rules.                                        |
| GRP-003, GRP-004                                 | C     | Create from multi-select and from plant page; "not in this group" prompt.   |
| CARE-001, CARE-004, CARE-005                     | D     | Plan validation, plant-only label flag, pause rules.                        |
| CARE-002, CARE-003                               | D     | Suggestion and mixed-need rules in `knowledge`.                             |
| CARE-010, CARE-011, CARE-012                     | D     | `schedule` next due after done, snooze, skip.                               |
| TODAY-001, TODAY-002, TODAY-003                  | D     | `rollup` grouping, coverage count, overdue order.                           |
| TODAY-004                                        | D     | `rollup` on the 4-bed fixture gives ≤ 6 rows.                               |
| TODAY-005, TODAY-006                             | D, C  | Projection for tabs; empty state with next task.                            |
| TODAY-010, TODAY-011, TODAY-012, TODAY-013       | C     | Row actions, 5 s undo, partial completion, labels, note and photo.          |
| NOTIF-001, NOTIF-002, NOTIF-003, NOTIF-004       | I     | Digest scheduler against a fake `Notifier` and `Clock`; tap opens Today.    |
| KNOW-001, KNOW-003, KNOW-005                     | C     | Plant and pest pages from a fake dataset; pest-check task.                  |
| KNOW-002, KNOW-004                               | D     | `windowDates` and ranking with fixture climates.                            |
| HIST-001, HIST-002, HIST-003                     | D, C  | History query, year filter, kept after finish, move and archive.            |
| HARV-001, HARV-002, HARV-003                     | D, C  | Harvest validation, entry points, season totals per unit.                   |
| OFF-001, OFF-002, OFF-003, OFF-004               | I     | Fake server offline and online; cache, marker, auto sync, disabled actions. |
| SYNC-001 to SYNC-007                             | D     | `resolveTask`, next task and follow-ups.                                    |
| SYNC-002, SYNC-004, SYNC-005, SYNC-008, SYNC-009 | I     | Two clients and a fake server; idempotency, rejection, clamp.               |

R2 criteria (SITE-001 to SITE-003, SITE-010 to SITE-012, TEAM-001 to
TEAM-004) are not in this spec. The model supports them as follows; their
spec lists their test ids:

| Ids                  | Model support                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------- |
| SITE-001             | `Garden.client` fields.                                                                                 |
| SITE-002, SITE-003   | Queries over all gardens with a role; switcher when there are 2 or more.                                |
| TEAM-001             | `Role` per garden and the `policy` table. Needs the TEAM-001 wording change in ADR 0002.                |
| TEAM-002, TEAM-003   | `assigneeId` on `CarePlan` (copied to new tasks) and on `Task`.                                         |
| TEAM-004             | `TaskAction.accountId` and `occurredAt`.                                                                |
| SITE-010 to SITE-012 | Query of tasks, actions, notes and photos per garden and day; `Note.internal` filters shared summaries. |

### Open points for the Product Owner and Product Designer

1. **Numbering.** The garden-model brief uses 0002, which `main` already uses
   for the walking skeleton. Rename it to 0003 to match this spec (process
   step 1), and rebase PR #15 on `main` (it has conflicts). Then the links at
   the top of this spec become relative links.
2. **Terms.** ADR 0002 makes the walking-skeleton garden the brief's "site".
   The brief's term table needs the same change.
3. **UI word for the unit of care.** Walking-skeleton decision 4 says "plot";
   this brief says "bed". Code uses `Bed` either way.
4. **Roles.** TEAM-001 (owner, member) against decision 9 (owner, editor,
   viewer), including whether an editor can delete beds.
5. **Delete.** BED-022 allows delete only from archive; WS-25 deletes a plot
   directly. One rule is needed for the same entity.

## Test ids

Every id below must appear in a test name under `src/**/*.test.*` once this
spec is `shipped`.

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
