# Brief 0003: User stories and acceptance criteria

Status: draft (Spec stage, product part)

Context: [brief](0003-garden-model.md). Flows and screens:
[design/0003-garden-model.md](../design/0003-garden-model.md). Terms and roles
follow the brief's terms table (ADR 0002: the garden is the unit of ownership
and access).

Rules for this file:

- Each criterion has a stable id (for example `BED-003`). Ids never change and
  are never reused. A removed criterion is struck through, not deleted.
- The id becomes the test id when the feature is split into specs under
  `docs/specs/`. The spec lists the ids it covers.
- "R1" and "R2" mark the release from the brief. Personas: P1 home gardener,
  P2 market gardener, P3 garden-maintenance business.
- "Garden" is one place. Criteria with the prefix `SITE-` keep their ids from
  the first draft; they now describe gardens, not a separate site entity.
- Default numbers (for example "3 days") are product defaults the user can
  change where the criterion says so.

## E1. Places: gardens, areas and beds

**S1.1 (R1, P1).** As a home gardener, I want to add my beds by name and type,
so that the app matches how my garden is laid out.

- BED-001: A garden with no beds shows an empty state with one primary action, "Add your first bed", and the text "A bed can be a raised bed, a row, a greenhouse bench or a group of pots." No area setup is required before the first bed.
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
- BED-021: An archived bed shows no tasks, does not appear on the garden screen, and remains visible under "Archived" with its full history.
- BED-022: Only the owner can delete a bed, and only from the archive. The confirm step shows the bed name and the number of plantings and harvest records that will be deleted. Editors see no delete action. The same rule applies to areas, plantings and gardens (archive first, then delete from the archive).

## E2. Plantings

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
- PLT-012: Moving a planting to "finished" stops all care plans that target only that planting and removes the planting from bed-level and group-level task counts.
- PLT-013: A planting can be moved to another bed. Its history keeps both beds with dates.

## E3. Groups

**S3.1 (R1, P1, P2).** As a grower, I want to save a group of beds or plantings
across my garden, so that I can care for them together (for example "all
tomatoes" or "patio pots").

- GRP-001: A group has a name and one or more members. A member is a bed or a planting. A group can mix both.
- GRP-002: A planting or bed can be in more than one group. All members of a group are in the same garden.
- GRP-003: The user can create a group from a multi-select on the garden screen (beds) or on a plant's knowledge page ("Group all my tomatoes").
- GRP-004: "Group all my <plant>" creates a group of all active plantings of that plant. Plantings of that plant added later are **not** added automatically; the group screen shows "2 new tomato plantings are not in this group — add them?".
- GRP-005: Deleting a group deletes its care plans after a confirm step that lists them. Members are not changed.

## E4. Care plans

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

## E5. Today list and tasks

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

## E6. Reminders

**S6.1 (R1, P1).** As a grower, I want one daily reminder, so that I am not
flooded with notifications.

- NOTIF-001: By default the app sends one daily digest notification at 08:00 local time when at least one task is due or overdue. Text: "<n> tasks today in <garden name>", for example "4 tasks today in Back garden".
- NOTIF-002: No digest is sent on days with 0 due or overdue tasks.
- NOTIF-003: The user can change the digest time, turn it off, or turn on per-task notifications for chosen actions (for example only "harvest").
- NOTIF-004: Tapping the digest opens the Today list.

## E7. Plant knowledge

**S7.1 (R1, P1).** As a home gardener, I want plant guidance that knows my garden,
so that I know what to do and what to plant next.

- KNOW-001: Each library plant has a page with: water need (low, medium, high), sun need, spacing, days to harvest, sow and plant-out windows, common pests and diseases, and companion notes.
- KNOW-002: When the garden has a location, sow and plant-out windows show as dates for this garden (for example "Sow outdoors 15 Apr – 31 May"), not as generic months.
- KNOW-003: A plant page opened from a planting also shows that planting's stage and the next stage's typical timing (for example "Harvest from about 12 Jul").
- KNOW-004: A bed screen has "What can I plant here now?". It lists library plants whose sow or plant-out window includes today at the garden, sorted so that plants of a different family from the last finished planting in the bed show first.
- KNOW-005: Pest and disease pages list symptoms, a photo, and actions. "Start a pest check" creates a once-only pest-check task on the chosen bed or group.

## E8. Bed history and harvests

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

## E9. Working outdoors

**S9.1 (R1, all).** As a grower in a garden with weak signal, I want to see and
complete today's tasks without a connection, so that the app works where I work.

- OFF-001: With no connection, the Today list, bed screens and history of the last 12 months open and show the last synced data.
- OFF-002: With no connection, the user can complete, skip and snooze tasks, add notes, and log harvests. These changes show at once with a "Not synced yet" marker.
- OFF-003: When the connection returns, pending changes sync without user action, and the marker goes away.
- OFF-004: Creating beds and plantings offline is not required in R1. These actions show "Needs a connection" and stay disabled.

## E10. Businesses: many gardens, clients and sharing (R2)

**S10.1 (R2, P2, P3).** As a business owner, I want one garden per
location or client, so that I never mix up client gardens.

- SITE-001: One account can have a role on many gardens. Each garden has a name, a location, and optional client name, phone and email.
- SITE-002: When an account has a role on 2 or more gardens, a garden switcher shows at the top of every screen. The Today list has a filter "All gardens / <garden>" and groups rows by garden first.
- SITE-003: When an account has a role on 1 garden, the garden switcher and garden grouping are hidden.

**S10.2 (R2, P2, P3).** As a business owner, I want to share gardens with helpers and
assign tasks to them, so that each person knows their work.

- TEAM-001: The owner of a garden can invite a person by email and give them a role on that garden: editor or viewer. The owner can share several gardens in one step; this gives one role per garden. Each role allows exactly the actions in the brief's role table: an editor sees the garden, completes tasks, logs harvests and notes, adds, edits and archives, but cannot delete or manage roles; a viewer only sees.
- TEAM-002: An owner can assign a care plan or a single task to one editor of that garden. Assigned tasks show the assignee's initials on the row.
- TEAM-003: An editor's Today list shows by default only tasks assigned to them, with a toggle "All tasks in my gardens".
- TEAM-004: Each completed task records who completed it and when; this shows in the bed history.

**S10.3 (R2, P3).** As a garden-maintenance business, I want a visit view and a
visit summary for the client, so that I can show what was done.

- SITE-010: A garden has a "Visit" view: all tasks due in that garden up to and including today, in one list, with notes from the last visit.
- SITE-011: "Finish visit" creates a summary of completed tasks, notes and photos from that day in that garden. The owner can share it as a link or a PDF.
- SITE-012: A shared summary contains no data from other gardens and no team-internal notes (notes marked "internal").

## Traceability to success measures

| Measure | Criteria                                    |
| ------- | ------------------------------------------- |
| SM1     | BED-001, BED-002, PLT-001, PLT-002, PLT-004 |
| SM2     | CARE-002, TODAY-002, TODAY-004, NOTIF-001   |
| SM3     | TODAY-010                                   |
| SM4     | TODAY-001, TODAY-012, CARE-010, NOTIF-001   |
| SM5     | TEAM-002, TEAM-003                          |
| SM6     | KNOW-002, KNOW-004                          |
| SM7     | All R1 criteria                             |
