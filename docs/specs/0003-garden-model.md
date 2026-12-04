# 0003: Garden model (beds, care by bed, Today list, offline tasks)

Status: draft

Design (flows, screens, states):
[design/0003-garden-model.md](../design/0003-garden-model.md) · Technical
spec: [design/0003-garden-model-tech.md](../design/0003-garden-model-tech.md) ·
ADRs: [0004](../adr/0004-garden-membership-access-control.md),
[0008](../adr/0008-no-account-space-above-the-garden.md),
[0009](../adr/0009-offline-task-actions-outbox.md),
[0010](../adr/0010-concurrent-task-completion.md),
[0011](../adr/0011-region-neutral-climate-and-plant-knowledge.md). Builds on
the [walking skeleton](0002-walking-skeleton.md): its decisions 2, 7 and 9 (no
team accounts, sharing per garden, owner/editor/viewer roles) apply here.

This spec covers release 1 (R1, home growers). Criteria marked R2 describe the
business release; they keep their ids, and their test ids go in the R2 spec.

## Why

### Problem

Plant-care apps such as Planta are good at two things: they remind you when a
plant needs care, and they tell you how to care for it. They model the world
as **one plant at a time**. That works for houseplants. It breaks for a
vegetable garden:

- A raised bed holds 6 to 30 plants of several crops. You water the bed, not
  each plant. A per-plant app creates one reminder per plant, so a 4-bed garden
  produces 40+ near-identical reminders a day, and the grower stops reading them.
- Growers think in places (area, bed, row, container group) and in seasons
  (what goes in this bed after the garlic comes out). A flat plant list has no
  place and no history.
- Gardening businesses (market gardens, garden-maintenance services) look after
  many gardens and need to split work between people. A personal plant list has no
  client gardens, shared access or assignees.

Rooted keeps what per-plant apps do well (care reminders and plant knowledge)
and moves the core model up one level: **a bed holds many plantings, and care
happens on a bed or a group, with per-plant care as the exception.**

### Personas

**P1 — Ana, home gardener.** Back garden with 4 raised beds and 8 pots on a
patio. Grows vegetables and herbs, 15 to 25 plantings per season. Checks her
phone in the morning and in the garden with dirty hands. Goal: know what to do
today in under a minute, and learn what to plant next. Constraint: 10 to 30
minutes a day, patchy Wi-Fi at the end of the garden.

**P2 — Rui, market gardener (small business).** 0.5 ha site, 40 beds in rows,
2 seasonal helpers. Successive sowings of the same crop across many beds. Goal:
plan which beds get what, give helpers a clear daily list, and record harvests
per bed. Constraint: works from a phone in the field and a laptop in the
evening; helpers have their own phones and less training.

**P3 — Sofia, garden-maintenance business.** Looks after 25 client gardens with
a team of 3. Each client garden has its own beds and plants. Goal: see this
week's visits, know what each garden needs on arrival, and show the client what
was done. Constraint: on the road, limited signal, must not mix up clients.

P1 is the primary persona for the first release. P2 and P3 shape the model
(many gardens per account, roles, assignees) so that it does not need a redesign later.

### Success measures

Measured in moderated usability tests (5 participants per persona, before
release) and from product analytics (after release).

| Id  | Measure                                                                                                       | Target           |
| --- | ------------------------------------------------------------------------------------------------------------- | ---------------- |
| SM1 | Time for a new P1 user to create a garden, 2 beds and 6 plantings                                             | ≤ 5 min (median) |
| SM2 | Reminders on the Today list for a garden of 4 beds and 20 plantings with default care plans, on a typical day | ≤ 6 items        |
| SM3 | Taps to mark watering of a whole bed as done, from the Today list                                             | 1 tap            |
| SM4 | Share of due tasks completed or skipped (not ignored) within 24 h, weeks 2 to 6 after sign-up                 | ≥ 60 %           |
| SM5 | P2/P3 participants who can assign a day's tasks to a helper and the helper finds them, without help           | ≥ 4 of 5         |
| SM6 | Participants who answer "what can I plant in this bed now?" correctly using only the app                      | ≥ 4 of 5         |
| SM7 | 4-week retention of users who created at least 1 bed                                                          | ≥ 35 %           |

### Non-goals

- Plant identification from photos.
- Inventory of seeds, tools and supplies (vision item; later spec).
- Invoicing, quotes, payments and time tracking for businesses.
- Sensors, weather stations and irrigation control.
- Social feed, community or marketplace.
- A drawn-to-scale garden map. R1 uses lists and simple bed cards; a map is a later spec.
- Houseplant-only care. It works (a bed can be a single pot) but it is not the design target.

### Product decisions

#### Core model

```mermaid
flowchart TD
  A[Account<br/>one person] -->|role: owner, editor or viewer| G[Garden<br/>one place: home garden or one client site]
  G --> AR[Area, optional<br/>backyard, allotment no. 12, field A]
  AR --> B[Bed<br/>raised bed, row, in-ground bed, container group]
  G --> B
  B --> PL[Planting<br/>a crop or variety, a count, a date, a stage]
  GR[Group<br/>a saved set of beds and/or plantings in one garden] -.-> B
  GR -.-> PL
  CP[Care plan<br/>repeating care: water, feed, prune, check pests] --> B
  CP --> GR
  CP --> PL
  CP --> T[Task<br/>one dated to-do, shown as a reminder]
  K[Plant knowledge<br/>care needs, spacing, timing, pests] -.suggests.-> CP
```

Terms used in every Rooted doc. They follow
[ADR 0004](../adr/0004-garden-membership-access-control.md) and
[ADR 0008](../adr/0008-no-account-space-above-the-garden.md): the garden is the
unit of ownership and access, and there is no account space or "site" above it.

| Term      | Meaning                                                                                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account   | One person. An account has a role on each garden it can open. There are no team or company accounts.                                                                   |
| Garden    | One physical place with one location and climate (frost dates, coldest winter temperature). All data belongs to one garden. A business has one garden per client site. |
| Role      | An account's role on one garden: owner, editor or viewer. The account that creates a garden is its owner. Permissions are in the table below.                          |
| Area      | A named part of a garden that holds beds, for example "Allotment no. 12" or "Field A". Optional: a bed can sit directly in the garden.                                 |
| Bed       | The unit of care, and the UI word for it. Any growing space that is cared for as one: raised bed, row, in-ground bed, greenhouse bench, a group of pots.               |
| Planting  | One crop or variety in one bed: plant, variety, count or area, date sown or planted, stage (planned, sown, growing, harvesting, finished).                             |
| Group     | A saved, named set of beds and/or plantings in the same garden, for example "all tomatoes" or "balcony pots". Used to target care.                                     |
| Care plan | A repeating care action (water, feed, prune, pest check, harvest, custom) on a bed, a group or a planting.                                                             |
| Task      | One dated instance of a care plan, or a one-off to-do. A task can be assigned to a person with a role on the garden (R2).                                              |
| Knowledge | Plant, pest and seasonal guidance, shown in context of the grower's own beds and garden.                                                                               |

"Bed" replaces the walking skeleton's UI word "plot" (decision 4): a bed is any
growing space, including a row, a greenhouse bench or a group of pots, and the
empty state names these examples. "Plot" is not used as a UI word, so it cannot
mean two things.

Roles (walking-skeleton decision 9, with the delete rule of this spec):

| Action                                                     | Owner | Editor | Viewer |
| ---------------------------------------------------------- | ----- | ------ | ------ |
| View the garden, its beds, plantings, tasks and history    | yes   | yes    | yes    |
| Complete, skip and snooze tasks; add notes; log harvests   | yes   | yes    | no     |
| Add and edit areas, beds, plantings, groups and care plans | yes   | yes    | no     |
| Archive and restore areas, beds and plantings              | yes   | yes    | no     |
| Delete groups and care plans (history kept)                | yes   | yes    | no     |
| Delete archived items (permanent)                          | yes   | no     | no     |
| Rename or delete the garden; manage who has a role         | yes   | no     | no     |

Delete rule for places and plantings (gardens, areas, beds, plantings):
archive first, then delete only from the archive. Only the owner deletes.
Archived items show in an "Archived (n)" section at the end of their list, as
in the walking skeleton; from there they can be restored or, by the owner,
deleted.

Groups and care plans are not archived. The owner or an editor deletes them;
the delete is soft: the item leaves every list and creates no new tasks, and
completed tasks and notes stay in the bed history (GRP-005).

**Finished or archived?** A planting is **finished** at the normal end of its
season (PLT-012): it leaves the active lists and stays in the bed history and
harvest totals. **Archive** is for clean-up and mistakes (a planting added to
the wrong bed, a bed that no longer exists). The planting menu shows "Mark
finished" first; "Archive" is lower in the menu.

#### Scope

First release (R1), aimed at P1:

- Gardens, areas, beds and plantings, with a list of bed cards per garden.
- Care plans on a bed, a group or a planting; plant knowledge suggests defaults.
- A Today list that rolls up tasks per bed or group, with complete, skip and
  snooze; per-planting exceptions.
- Reminders (one daily digest notification, plus per-task notification opt-in).
- Plant knowledge pages in context: care needs, spacing, days to harvest,
  common pests, what fits this bed now (season and frost dates of the garden).
- Season history per bed: what grew there, when, and harvest notes.
- Harvest log per planting (amount and date).
- Complete and view tasks without a connection; changes sync later.

Second release (R2), aimed at P2 and P3:

- One account works on many gardens (one garden per client site), with a client
  name and contact per garden.
- Garden sharing with the roles owner, editor and viewer (walking-skeleton
  decision 9), and task assignment.
- A per-garden visit view and a visit summary that can be shared with a client.

#### Assumptions

- A1: Most care in a vegetable garden is done per bed; per-plant care (staking
  one tomato, treating one plant) is less than 20 % of tasks. To check in
  usability research.
- A2: The garden's location gives frost dates and a coldest winter temperature good enough for
  "what to plant now" guidance; the user can override them.
- A3: One daily digest is preferred to one notification per task.
- A4: First run is an explicit "Create garden" step (WS-10), and SM1 counts
  it. After that, an account with a role on exactly 1 garden opens straight
  into that garden's Today list, and the garden switcher is hidden. With 2 or
  more gardens the app opens the last garden used and shows the switcher.
  **This replaces the walking-skeleton design assumption "Gardens is always
  the home screen"**; the Gardens list stays reachable from the switcher and
  from the Account tab.
- A5: Plant knowledge content is licensed or written by us; its source is a
  technical and legal question for the Architect and the Product Owner.

#### Questions

Answered (recorded as product decisions above):

- Q1 (Product Owner): R2 (business) is **not** in the first public release. The
  model only keeps room for it ([ADR 0008](../adr/0008-no-account-space-above-the-garden.md)).
- Q3 (Architect): two people complete the same task offline → every action is
  kept and the state follows fixed rules, with no conflict dialog
  ([ADR 0010](../adr/0010-concurrent-task-completion.md)).
- Q4 (Product Owner): the free/paid split is out of scope for now.
- Q5 (Product Owner): editors cannot delete places or plantings; they archive.
  The owner deletes, and only from the archive.
- Q6 (Product Owner): the UI word for the unit of care is "bed".
- Q7: archived items show in an "Archived (n)" section at the end of each
  list; there is no separate archive screen.
- Q8: groups and care plans are soft-deleted by the owner or an editor.
- Q9: finished is the normal end of a season; archive is for clean-up.

Open:

- Q2 (Product Owner): sources, regions and languages for plant knowledge. The
  app stores region-neutral values (frost dates, minimum temperature in °C), not
  a regional hardiness zone ([ADR 0011](../adr/0011-region-neutral-climate-and-plant-knowledge.md)),
  so the answer changes only the data import.

## Acceptance criteria

Rules:

- Each criterion has a stable id (for example `BED-003`), which is also its
  test id. Ids never change and are never reused. A removed criterion is
  struck through, not deleted.
- "R1" and "R2" mark the release. Personas: P1 home gardener, P2 market
  gardener, P3 garden-maintenance business.
- Criteria with the prefix `SITE-` keep their ids from the first draft; they
  describe gardens, not a separate site entity.
- Default numbers (for example "3 days") are product defaults the user can
  change where the criterion says so.
- The [technical spec](../design/0003-garden-model-tech.md#test-levels-and-the-criteria-map)
  names the test level for each criterion.

### E1. Places: gardens, areas and beds

**S1.1 (R1, P1).** As a home gardener, I want to add my beds by name and type,
so that the app matches how my garden is laid out.

- BED-001: A garden with no beds (for example, just after "Create garden", WS-10) shows an empty state with one primary action, "Add your first bed", and the text "A bed can be a raised bed, a row, a greenhouse bench or a group of pots." No area setup is required before the first bed.
- BED-002: Creating a bed requires only a name. Type (raised bed, row, in-ground, container group, greenhouse bench, other), size (length × width, or count of containers) and sun exposure (full sun, part shade, shade) are optional.
- BED-003: On first bed creation the app asks for the garden location once (if the garden has none) (place search or "use my location") to set frost dates. The user can skip; skipped location shows a banner on the knowledge pages "Add your location for planting dates".
- BED-004: Bed names are unique within a garden. A duplicate name shows an inline error and the bed is not saved.
- BED-005: The garden screen lists all beds as cards. Each card shows name, type, count of active plantings, and the count of tasks due today.

**S1.2 (R1, P1, P2).** As a grower with several areas, I want to group beds into
areas, so that I can find a bed fast.

- BED-010: A user can create an area and move a bed into or out of an area. The bed keeps its plantings, care plans and history.
- BED-011: The garden screen groups bed cards under area headings. Beds without an area show under "Other beds".
- BED-012: Area headings are hidden while a garden has 0 areas.

**S1.3 (R1).** As a grower, I want to archive a bed I no longer use, so that it
leaves my lists without losing its history.

- BED-020: Archiving a bed with active plantings asks the user to finish or move each active planting first; the dialog lists them.
- BED-021: An archived bed shows no tasks, leaves the active bed cards, and shows in an "Archived (n)" section at the end of the garden screen's bed list, with its full history. Owners and editors can restore it from there.
- BED-022: Only the owner can delete a bed, and only from the "Archived (n)" section. The confirm step shows the bed name and the number of plantings and harvest records that will be deleted. Editors see no delete action. The same rule applies to areas, plantings and gardens (archive first, then delete from the archive).
- BED-023: Archiving an area that still has active beds asks the user to move each active bed out of the area or archive it first; the dialog lists them. An archived area shows in an "Archived (n)" section at the end of the garden screen.

### E2. Plantings

**S2.1 (R1, P1).** As a home gardener, I want to add several crops to a bed in one
step, so that setting up a bed takes minutes, not an evening.

- PLT-001: From a bed, "Add plantings" opens a plant search. The user can select more than one plant before confirming.
- PLT-002: Each selected plant becomes one planting with defaults: count 1, stage "growing", date today. The user can change count (or area), variety, stage and date for each before confirming.
- PLT-003: A plant not in the library can be added by free-text name. It gets no knowledge-based care suggestions and is marked "Custom plant".
- PLT-004: Adding 6 plantings to an existing bed takes ≤ 12 taps when the defaults are accepted (search, select ×6, confirm, plus typing).

**S2.2 (R1).** As a grower, I want to move a planting through its stages, so that
care and guidance match where it is in its life.

- PLT-010: Stages are: planned, sown, transplanted, growing, harvesting, finished. A planting can skip stages.
- PLT-011: Changing the stage records the date of the change in the bed history.
- PLT-012: "Mark finished" is the normal end of a planting's season. Moving a planting to "finished" stops all care plans that target only that planting and removes the planting from bed-level and group-level task counts.
- PLT-013: A planting can be moved to another bed. Its history keeps both beds with dates.

### E3. Groups

**S3.1 (R1, P1, P2).** As a grower, I want to save a group of beds or plantings
across my garden, so that I can care for them together (for example "all
tomatoes" or "patio pots").

- GRP-001: A group has a name and one or more members. A member is a bed or a planting. A group can mix both.
- GRP-002: A planting or bed can be in more than one group. All members of a group are in the same garden.
- GRP-003: The user can create a group from a multi-select on the garden screen (beds) or on a plant's knowledge page ("Group all my tomatoes").
- GRP-004: "Group all my <plant>" creates a group of all active plantings of that plant. Plantings of that plant added later are **not** added automatically; the group screen shows "2 new tomato plantings are not in this group — add them?".
- GRP-005: The owner or an editor can delete a group. A confirm step lists the group's care plans, which are deleted with it. Members are not changed. The delete is soft: the group and its plans leave every list and create no new tasks; their completed tasks and notes stay in the bed history. A viewer sees no delete action.

### E4. Care plans

**S4.1 (R1, P1).** As a home gardener, I want care to be set per bed by default,
so that I get one reminder for the bed, not one per plant.

- CARE-001: A care plan has: target (one bed, one group, or one planting), action (water, feed, prune, pest check, harvest, sow, custom text), repeat (every N days, or on chosen weekdays, or once), start date, and optional note.
- CARE-002: When plantings with library data are added to a bed that has no watering plan, the app suggests one bed-level watering plan. The suggested interval is the shortest interval among the bed's plantings. The user can accept, edit or dismiss it.
- CARE-003: When the plantings in one bed have watering needs more than one category apart (for example "low" and "high"), the bed shows a notice "Mixed water needs" that names the plantings. The notice does not block anything.
- CARE-004: A care plan on a planting is offered only from the planting screen ("Care just for this plant"). It is labelled "Plant-only" wherever it shows.
- CARE-005: The user can pause a care plan until a date or indefinitely. A paused plan creates no tasks.

**S4.2 (R1).** As a grower, I want the app to adapt the next due date to when I
actually did the care, so that reminders follow reality.

- CARE-010: For "every N days" plans, the next task is due N days after the date the last task was completed, not after its due date.
- CARE-011: Snoozing a task moves only that task by 1 day (default) or to a chosen date. It does not change the plan.
- CARE-012: Skipping a task closes it as "skipped" and schedules the next task from the skip date.

### E5. Today list and tasks

**S5.1 (R1, P1).** As a home gardener, I want one list of what to do today,
rolled up by bed, so that I can see my day at a glance.

- TODAY-001: The Today list shows all tasks due today or overdue, grouped by action (water, feed, …) and then by target.
- TODAY-002: A bed-level or group-level task shows as one row with the target name and the count of plantings it covers, for example "Water · Bed 2 · 6 plantings".
- TODAY-003: Overdue tasks show first, with the number of days overdue.
- TODAY-004: For a garden of 4 beds with 20 plantings and only suggested care plans, the Today list on a day when all beds need water shows ≤ 6 rows. (Fixture-based test; supports SM2.)
- TODAY-005: The list has a "Tomorrow" and a "This week" tab with the same grouping.
- TODAY-006: When nothing is due, the list shows the empty state "Nothing due today" with the next due task and its date.

**S5.2 (R1, P1).** As a home gardener, I want to mark a whole bed as done in one
tap, and still note the exceptions, so that the common case is fast.

- TODAY-010: One tap on the row's check control completes the task for its whole target. The row shows "Done" with an "Undo" action for 5 s.
- TODAY-011: Opening a bed or group task shows its plantings with a check each, all checked by default. Unchecking a planting and confirming completes the task for the others and creates a plant-only task for each unchecked planting, due tomorrow.
- TODAY-012: Completing, skipping and snoozing are available on the row with a swipe or a menu, and on the task screen. Each action has a text label (not only an icon).
- TODAY-013: Completing a task can take an optional note and photo. They are stored in the bed history.

### E6. Reminders

**S6.1 (R1, P1).** As a grower, I want one daily reminder, so that I am not
flooded with notifications.

- NOTIF-001: By default the app sends one daily digest notification at 08:00 local time when at least one task is due or overdue. Text: "<n> tasks today in <garden name>", for example "4 tasks today in Back garden".
- NOTIF-002: No digest is sent on days with 0 due or overdue tasks.
- NOTIF-003: The user can change the digest time, turn it off, or turn on per-task notifications for chosen actions (for example only "harvest").
- NOTIF-004: Tapping the digest opens the Today list.

### E7. Plant knowledge

**S7.1 (R1, P1).** As a home gardener, I want plant guidance that knows my garden,
so that I know what to do and what to plant next.

- KNOW-001: Each library plant has a page with: water need (low, medium, high), sun need, spacing, days to harvest, sow and plant-out windows, common pests and diseases, and companion notes.
- KNOW-002: When the garden has a location, sow and plant-out windows show as dates for this garden (for example "Sow outdoors 15 Apr – 31 May"), not as generic months.
- KNOW-003: A plant page opened from a planting also shows that planting's stage and the next stage's typical timing (for example "Harvest from about 12 Jul").
- KNOW-004: A bed screen has "What can I plant here now?". It lists library plants whose sow or plant-out window includes today at the garden, sorted so that plants of a different family from the last finished planting in the bed show first.
- KNOW-005: Pest and disease pages list symptoms, a photo, and actions. "Start a pest check" creates a once-only pest-check task on the chosen bed or group.

### E8. Bed history and harvests

**S8.1 (R1, P1, P2).** As a grower, I want each bed to keep its seasons, so that
I can rotate crops and learn from last year.

- HIST-001: A bed screen has a "History" tab listing, newest first: plantings with start and end dates, stage changes, completed and skipped tasks, notes, photos and harvests.
- HIST-002: History can be filtered by year.
- HIST-003: History is kept when a planting is finished or moved, and when the bed is archived.

**S8.2 (R1, P1, P2).** As a grower, I want to log what I harvest, so that I know
what each bed produced.

- HARV-001: A harvest record has planting, date (default today), amount and unit (kg, g, count, bunch), and an optional note.
- HARV-002: A harvest can be logged from the planting, the bed, or a "harvest" task. From a bed, the user picks the planting first.
- HARV-003: The bed and planting screens show the season total per unit (for example "Tomato 'Sungold' — 4.2 kg, 2025").

### E9. Working outdoors

**S9.1 (R1, all).** As a grower in a garden with weak signal, I want to see and
complete today's tasks without a connection, so that the app works where I work.

- OFF-001: With no connection, the Today list, bed screens and history of the last 12 months open and show the last synced data.
- OFF-002: With no connection, the user can complete, skip and snooze tasks, add notes, and log harvests. These changes show at once with a "Not synced yet" marker.
- OFF-003: When the connection returns, pending changes sync without user action, and the marker goes away.
- OFF-004: Creating beds and plantings offline is not required in R1. These actions show "Needs a connection" and stay disabled.

### E10. Businesses: many gardens, clients and sharing (R2)

**S10.1 (R2, P2, P3).** As a business owner, I want one garden per
location or client, so that I never mix up client gardens.

- SITE-001: One account can have a role on many gardens. Each garden has a name, a location, and optional client name, phone and email.
- SITE-002: When an account has a role on 2 or more gardens, a garden switcher shows at the top of every screen. The Today list has a filter "All gardens / <garden>" and groups rows by garden first.
- SITE-003: When an account has a role on 1 garden, the garden switcher and garden grouping are hidden.

**S10.2 (R2, P2, P3).** As a business owner, I want to share gardens with helpers and
assign tasks to them, so that each person knows their work.

- TEAM-001: The owner of a garden can invite a person by email and give them a role on that garden: editor or viewer. The owner can share several gardens in one step; this gives one role per garden. Each role allows exactly the actions in the role table (Product decisions → Core model): an editor sees the garden, completes tasks, logs harvests and notes, adds, edits and archives, and deletes groups and care plans, but cannot delete places or plantings or manage roles; a viewer only sees.
- TEAM-002: An owner can assign a care plan or a single task to one editor of that garden. Assigned tasks show the assignee's initials on the row.
- TEAM-003: An editor's Today list shows by default only tasks assigned to them, with a toggle "All tasks in my gardens".
- TEAM-004: Each completed task records who completed it and when; this shows in the bed history.

**S10.3 (R2, P3).** As a garden-maintenance business, I want a visit view and a
visit summary for the client, so that I can show what was done.

- SITE-010: A garden has a "Visit" view: all tasks due in that garden up to and including today, in one list, with notes from the last visit.
- SITE-011: "Finish visit" creates a summary of completed tasks, notes and photos from that day in that garden. The owner can share it as a link or a PDF.
- SITE-012: A shared summary contains no data from other gardens and no team-internal notes (notes marked "internal").

### Traceability to success measures

| Measure | Criteria                                    |
| ------- | ------------------------------------------- |
| SM1     | BED-001, BED-002, PLT-001, PLT-002, PLT-004 |
| SM2     | CARE-002, TODAY-002, TODAY-004, NOTIF-001   |
| SM3     | TODAY-010                                   |
| SM4     | TODAY-001, TODAY-012, CARE-010, NOTIF-001   |
| SM5     | TEAM-002, TEAM-003                          |
| SM6     | KNOW-002, KNOW-004                          |
| SM7     | All R1 criteria                             |

### Offline sync (technical criteria)

The technical spec adds these criteria for offline sync. They come from
[ADR 0009](../adr/0009-offline-task-actions-outbox.md) and
[ADR 0010](../adr/0010-concurrent-task-completion.md), which answers the
question Q3:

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

Flows, screens, states and copy:
[design/0003-garden-model.md](../design/0003-garden-model.md). Components,
data model, API, rules and test levels:
[design/0003-garden-model-tech.md](../design/0003-garden-model-tech.md).

## Test ids

Every id below must appear in a test name once this spec is `shipped`.

- Places: BED-001, BED-002, BED-003, BED-004, BED-005, BED-010, BED-011, BED-012, BED-020, BED-021, BED-022, BED-023
- Plantings: PLT-001, PLT-002, PLT-003, PLT-004, PLT-010, PLT-011, PLT-012, PLT-013
- Groups: GRP-001, GRP-002, GRP-003, GRP-004, GRP-005
- Care plans: CARE-001, CARE-002, CARE-003, CARE-004, CARE-005, CARE-010, CARE-011, CARE-012
- Today: TODAY-001, TODAY-002, TODAY-003, TODAY-004, TODAY-005, TODAY-006, TODAY-010, TODAY-011, TODAY-012, TODAY-013
- Reminders: NOTIF-001, NOTIF-002, NOTIF-003, NOTIF-004
- Knowledge: KNOW-001, KNOW-002, KNOW-003, KNOW-004, KNOW-005
- History and harvests: HIST-001, HIST-002, HIST-003, HARV-001, HARV-002, HARV-003
- Offline: OFF-001, OFF-002, OFF-003, OFF-004
- Sync: SYNC-001, SYNC-002, SYNC-003, SYNC-004, SYNC-005, SYNC-006, SYNC-007, SYNC-008, SYNC-009
