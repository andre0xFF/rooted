# Technical spec 0003: Garden model

Status: draft

Spec: [specs/0003-garden-model.md](../specs/0003-garden-model.md) · Brief,
stories and flows: `docs/briefs/0003-garden-model*.md` and
`docs/design/0003-garden-model.md` (PR #15) · Builds on
[technical spec 0002](0002-walking-skeleton-tech.md)

Reader: the developer who builds the garden model, and the reviewer who
checks the build against the spec. The criteria in the stories file are the
source of truth for behaviour. This document says how the system meets them.

Decisions: [ADR 0008](../adr/0008-no-account-space-above-the-garden.md) (no
level above the garden), [ADR 0009](../adr/0009-offline-task-actions-outbox.md)
(offline outbox), [ADR 0010](../adr/0010-concurrent-task-completion.md) (two
people complete the same task offline),
[ADR 0011](../adr/0011-region-neutral-climate-and-plant-knowledge.md) (climate
and plant knowledge). Everything in ADRs 0002 to 0007 still applies.

## Components

The layout of technical spec 0002 stays. The garden model adds:

| Folder              | Responsibility                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| `shared/garden/`    | Pure TS: entity types and field rules, `schedule` (next due date, pause, snooze), `resolveTask`, follow-ups. |
| `shared/today/`     | `rollup`: Today, Tomorrow and This week rows from open tasks.                                                |
| `shared/knowledge/` | `windowDates`, care suggestions, mixed water needs, "plant here now" ranking. Dataset types.                 |
| `server/usecases/`  | Areas, beds, plantings, groups, care plans, tasks, notes, harvests, snapshot. All call `authorize` first.    |
| `server/adapters/`  | `ClimateSource` adapter; Hono routes for the new endpoints.                                                  |
| `src/sync/`         | Outbox sender, snapshot loader, "Not synced yet" state.                                                      |
| `src/digest/`       | Builds and schedules the daily digest through the `Notifier` port.                                           |
| `src/` screens      | Today, Garden, Bed, Group, Task, Plant, History, Archived.                                                   |
| `knowledge/`        | Import scripts and the published dataset files (ADR 0011).                                                   |

Host ports added to the three of ADR 0006: `LocalStore` and `Notifier`
(ADR 0009). The `shared/` functions run on the server and in the client, so an
offline action shows the same result before and after sync.

## Data model

New and changed tables. Every table has `id uuid` (made by the client, as in
ADR 0005), `garden_id`, `created_at` and `updated_at`, unless stated. Dates
without a time are calendar dates in the garden's time zone.

| Table             | Columns                                                                                                                                                                                                                                                           | Notes                                                                                      |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `gardens`         | adds `latitude`, `longitude`, `place_name`, `time_zone`, `last_frost`, `first_frost`, `min_winter_temp_c`, `archived_at`; R2: `client_name`, `client_phone`, `client_email`                                                                                       | Climate per ADR 0011. All new columns nullable.                                            |
| `areas`           | `name`, `archived_at`                                                                                                                                                                                                                                             | Unique `(garden_id, lower(name))`.                                                         |
| `beds`            | adds `area_id` (nullable), `type`, `length_m`, `width_m`, `container_count`, `sun`, `archived_at`                                                                                                                                                                 | Unique `(garden_id, lower(name))` as in spec 0002, which is BED-004.                       |
| `plantings`       | adds `plant_id` (nullable), `variety`, `area_m2`, `stage`, `finished_on`, `archived_at`                                                                                                                                                                           | `plant_name` stays: library name or custom name (PLT-003). `date_planted` is the start.    |
| `planting_events` | `planting_id`, `kind` (stage, moved), `from_value`, `to_value`, `on`                                                                                                                                                                                              | History of stage changes and moves (PLT-011, PLT-013).                                     |
| `groups`          | `name`, `deleted_at`                                                                                                                                                                                                                                              | Members in the same garden only (ADR 0008).                                                |
| `group_members`   | `group_id`, `kind` (bed, planting), `target_id`                                                                                                                                                                                                                   | No `id`; key is all three columns.                                                         |
| `care_plans`      | `target_kind` (bed, group, planting), `target_id`, `action`, `custom_label`, `repeat_kind` (every_n_days, weekdays, once), `every_n`, `weekdays`, `start_on`, `note`, `paused_until`, `paused_indefinitely`, `suggested`, `deleted_at`; R2: `assignee_account_id` | `suggested` is true until the user accepts the suggestion (CARE-002).                      |
| `tasks`           | `source` (plan, one_off, follow_up), `care_plan_id`, `seq`, `parent_task_id`, `planting_id`, `target_kind`, `target_id`, `action`, `due_on`; R2: `assignee_account_id`                                                                                            | Ids per ADR 0010. State, resolution date and snooze date are computed from `task_actions`. |
| `task_actions`    | `task_id`, `kind` (done, skipped, snoozed, undo), `account_id`, `occurred_at`, `received_at`, `covered_planting_ids`, `snooze_to`, `undoes`, `note`, `photo_url`                                                                                                  | Append only.                                                                               |
| `harvests`        | `planting_id`, `on`, `amount`, `unit` (kg, g, count, bunch), `note`, `account_id`                                                                                                                                                                                 | HARV-001. Append only offline.                                                             |
| `notes`           | `target_kind` (bed, planting), `target_id`, `text`, `photo_url`, `on`, `account_id`; R2: `internal`                                                                                                                                                               | History entries.                                                                           |

History (HIST-001) is a query, not a table: planting events, plantings with
start and end, task actions, notes, photos and harvests of a bed, newest first.
Finish, move and archive only set values; nothing is deleted (HIST-003).
Groups and care plans are soft-deleted (`deleted_at`), so their task history
stays.

## API

All under `/api/gardens/:gardenId`, with the error codes of technical spec
0002 §3. Creates use `PUT` with `If-None-Match: *`.

| Method and path                                           | Purpose                                                         | Offline (ADR 0009) |
| --------------------------------------------------------- | --------------------------------------------------------------- | ------------------ |
| `GET /snapshot`                                           | Everything OFF-001 needs, with `ETag`                           | read from cache    |
| `PUT /areas/:id`, `POST …/archive`, `…/restore`, `DELETE` | Areas; delete only when archived (owner)                        | no                 |
| `PUT /beds/:id` (adds the new fields), `POST …/move`      | Bed details; move into or out of an area (BED-010)              | no                 |
| `PUT /plantings` (array)                                  | Add several plantings in one request (PLT-001)                  | no                 |
| `POST /plantings/:id/stage`, `POST …/move`                | Stage change and move (PLT-011, PLT-013)                        | no                 |
| `PUT /groups/:id`, `DELETE /groups/:id`                   | Groups and members                                              | no                 |
| `PUT /care-plans/:id`, `POST …/pause`, `DELETE`           | Care plans                                                      | no                 |
| `PUT /task-actions/:id`                                   | Done, skipped, snoozed, undo                                    | yes                |
| `PUT /tasks/:id`                                          | One-off task, for example a pest check (KNOW-005)               | no                 |
| `PUT /notes/:id`, `PUT /harvests/:id`                     | Notes and harvests                                              | yes                |
| `GET /history?bed=…&year=…`                               | Bed history older than the 12 months in the snapshot (HIST-002) | no                 |

The plant dataset is static files outside `/api` (ADR 0011). The `Geocoder`
port (place search, BED-003) calls a geocoding service from the server so its
key stays secret. That service is chosen with the climate source.

Status codes added: `409 not_archived` (delete before archive), `409
has_active_plantings` (BED-020, with the list), `409 has_active_beds`
(archiving an area that still has active beds, by the same rule as BED-020; the stories do not say this yet). A role that may
view but not do the action gets `403 forbidden`; a garden without a role still
gets `404` (ADR 0004).

## Rules

### Scheduling (CARE-001 to CARE-012)

- A care plan has at most one open task. Overdue care is one row with "n days
  overdue" (TODAY-003), not a backlog of rows.
- `every_n_days`: task 1 is due on `start_on`. Task `n + 1` is due on the
  resolution date of task `n` plus N days, for done and skipped alike
  (CARE-010, CARE-012).
- `weekdays`: task `n + 1` is due on the first chosen weekday after the later
  of the resolution date and the due date of task `n`.
- `once`: no next task.
- Snooze is a task action. The effective due date is the latest snooze date, or
  `due_on` (CARE-011). The plan does not change.
- Pause: no task is made while paused, and the open task is hidden. On resume
  the open task is due on the later of its due date and the resume date
  (CARE-005).
- A planting that finishes stops plans that target only it and leaves bed and
  group counts (PLT-012). Archiving a bed stops plans that target it
  (BED-021).
- Tomorrow and This week (TODAY-005) show the open task when it falls in
  range, plus the next tasks computed as if each is done on its due date.
  Computed tasks are not stored.
- Concurrent actions on one task follow ADR 0010.

### Today rollup (TODAY-001 to TODAY-006)

`rollup(openTasks, garden, today)` returns rows for tasks with an effective due
date on or before today, grouped by action and then by target, overdue first.
A bed or group task is one row. Its coverage count is the number of active
plantings in the target; for a group, the union of the member beds' plantings
and the member plantings, each counted once (TODAY-002). Suggested plans are
per bed (CARE-002), so 4 beds with 20 plantings give at most 4 watering rows
plus plant-only rows (TODAY-004).

### Care suggestions and knowledge

- CARE-002: when a bed with library plantings has no watering plan, suggest
  one with the shortest default interval among those plantings for their
  stage.
- CARE-003: water needs are ordered low < medium < high. When the bed's
  plantings include both low and high, show "Mixed water needs" and name them.
- KNOW-002, KNOW-004: `windowDates` with the garden's climate (ADR 0011).
  KNOW-004 lists plants whose window contains today, with plants of a family
  other than the bed's last finished planting first.
- BED-003: without a location, windows show as text relative to frost, and
  the banner shows.

### Archive and delete (BED-020 to BED-022)

The rule of spec 0002 applies to areas, beds, plantings and gardens: archive
first, delete only from the archive, owner only (ADR 0008). Archiving a bed
needs no active plantings (BED-020). An archived bed keeps its history and can
be opened read only from the Archived list (BED-021).

### Reminders (NOTIF-001 to NOTIF-004)

The digest is a local notification that the device schedules from its cached
data. It works offline and needs no push server. It is scheduled again after
every snapshot and every task action. Trade-off: an account with two phones
gets two digests, and in R2 a task assigned while a device is offline is not in
its digest. R2 can move the digest to server push if that matters.

## Test levels and the criteria map

The four levels of ADR 0007: **unit**, **api**, **component**, **e2e**. Every
test name starts with its criterion id. Fixture gardens live in
`shared/garden/__fixtures__/`; one is the garden of 4 beds and 20 plantings
for TODAY-004. SYNC-001 runs every order of each set of up to 5 actions.

| Ids                                              | Level(s)             | Notes                                                                     |
| ------------------------------------------------ | -------------------- | ------------------------------------------------------------------------- |
| BED-001, BED-005, BED-011, BED-012               | component            | Garden screen states and bed cards from a fake API.                       |
| BED-002, BED-004                                 | unit, api, component | Field rules; unique name in the garden; inline errors.                    |
| BED-003                                          | component            | Location asked once; skip shows the banner on a plant page.               |
| BED-010                                          | api                  | Move keeps plantings, plans and history.                                  |
| BED-020, BED-021, BED-022                        | api, component       | `has_active_plantings`, tasks hidden, owner-only delete from the archive. |
| PLT-001, PLT-002, PLT-003                        | component            | Multi-select, defaults, "Custom plant".                                   |
| PLT-004                                          | component            | Counts user events from the bed screen to 6 saved plantings.              |
| PLT-010, PLT-011, PLT-012, PLT-013               | unit, api            | Stage rules and plan stop in `shared/`; events stored.                    |
| GRP-001, GRP-002, GRP-005                        | api                  | Members, same-garden rule, soft delete of plans.                          |
| GRP-003, GRP-004                                 | component            | Create from multi-select and plant page; "not in this group" prompt.      |
| CARE-001, CARE-004, CARE-005                     | unit                 | Plan rules, plant-only label, pause.                                      |
| CARE-002, CARE-003                               | unit                 | Suggestion and mixed-need rules.                                          |
| CARE-010, CARE-011, CARE-012                     | unit                 | `schedule` after done, snooze, skip.                                      |
| TODAY-001, TODAY-002, TODAY-003, TODAY-004       | unit                 | `rollup` grouping, coverage count, overdue order, fixture with ≤ 6 rows.  |
| TODAY-005, TODAY-006                             | unit, component      | Computed next tasks; empty state with the next task.                      |
| TODAY-010, TODAY-011, TODAY-012, TODAY-013       | component            | One-tap done, 5 s undo, partial completion, text labels, note and photo.  |
| NOTIF-001, NOTIF-002, NOTIF-003                  | unit                 | Digest text and schedule with a fake `Clock` and `Notifier`.              |
| NOTIF-004                                        | component            | Opening from the digest shows Today.                                      |
| KNOW-001, KNOW-003, KNOW-005                     | component            | Plant and pest pages from a fake dataset; pest-check task.                |
| KNOW-002, KNOW-004                               | unit                 | `windowDates` and ranking with fixture climates, both hemispheres.        |
| HIST-001, HIST-002, HIST-003                     | api, component       | History query and year filter; kept after finish, move and archive.       |
| HARV-001, HARV-002, HARV-003                     | unit, component      | Harvest rules and totals per unit; entry points.                          |
| OFF-001, OFF-002, OFF-003, OFF-004               | component, e2e       | component: fake API offline and back. e2e: browser set offline.           |
| SYNC-001, SYNC-003, SYNC-006, SYNC-007           | unit                 | `resolveTask` and follow-ups.                                             |
| SYNC-002, SYNC-004, SYNC-005, SYNC-008, SYNC-009 | api, component       | Two clients' writes in both orders; rejection notice; clamp.              |

## R2: how the model supports it

R2 criteria are not in this spec. Their spec lists their test ids.

| Ids                  | Model support                                                                                            |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| SITE-001             | Client columns on `gardens`.                                                                             |
| SITE-002, SITE-003   | Query over every garden with a role; switcher with 2 or more (ADR 0008).                                 |
| TEAM-001             | `garden_members` and the role table of ADR 0004 with the `delete` action of ADR 0008.                    |
| TEAM-002, TEAM-003   | `assignee_account_id` on `care_plans` (copied to new tasks) and on `tasks`.                              |
| TEAM-004             | `task_actions.account_id` and `occurred_at`.                                                             |
| SITE-010 to SITE-012 | Query of tasks, actions, notes and photos per garden and day; `notes.internal` filters shared summaries. |

## Risks

- **No native host app.** `LocalStore` and `Notifier` need it. Until then the
  Lynx bundle is online only and has no digest (ADR 0009). Offline is proven
  on the web bundle.
- **Climate and geocoding sources.** Not chosen; licences not checked
  (ADR 0011). KNOW-002 and BED-003 depend on them.
- **Plant content (Q2).** The dataset format is fixed; its content is not.
  Tests use a fixture dataset.
