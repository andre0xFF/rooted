# Brief 0003: Garden model — beds and care by bed

Status: draft (Brief stage)

Related: [user stories and acceptance criteria](0003-garden-model-stories.md),
[flows, screens and states](../design/0003-garden-model.md),
technical spec `docs/specs/0003-garden-model.md` and ADRs 0002–0005 (PR #19).
Builds on the [walking skeleton](0002-walking-skeleton.md): its decisions 2, 7
and 9 (no team accounts, sharing per garden, owner/editor/viewer roles) apply
here unchanged.

## Problem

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

## Core model (behavioural, not technical)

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
ADR 0002: the garden is the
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

Roles (walking-skeleton decision 9, with the delete rule of this brief):

| Action                                                     | Owner | Editor | Viewer |
| ---------------------------------------------------------- | ----- | ------ | ------ |
| View the garden, its beds, plantings, tasks and history    | yes   | yes    | yes    |
| Complete, skip and snooze tasks; add notes; log harvests   | yes   | yes    | no     |
| Add and edit areas, beds, plantings, groups and care plans | yes   | yes    | no     |
| Archive and restore areas, beds and plantings              | yes   | yes    | no     |
| Delete archived items (permanent)                          | yes   | no     | no     |
| Rename or delete the garden; manage who has a role         | yes   | no     | no     |

Delete rule, the same for every entity: archive first, then delete only from
the archive. Only the owner deletes.

## Personas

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

## Success measures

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

## Scope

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

## Non-goals

- Plant identification from photos.
- Inventory of seeds, tools and supplies (vision item; later brief).
- Invoicing, quotes, payments and time tracking for businesses.
- Sensors, weather stations and irrigation control.
- Social feed, community or marketplace.
- A drawn-to-scale garden map. R1 uses lists and simple bed cards; a map is a later brief.
- Houseplant-only care. It works (a bed can be a single pot) but it is not the design target.

## Assumptions

- A1: Most care in a vegetable garden is done per bed; per-plant care (staking
  one tomato, treating one plant) is less than 20 % of tasks. To check in
  usability research.
- A2: The garden's location gives frost dates and a coldest winter temperature good enough for
  "what to plant now" guidance; the user can override them.
- A3: One daily digest is preferred to one notification per task.
- A4: A home grower with one garden goes straight into it; the garden switcher
  shows only when an account has a role on 2 or more gardens.
- A5: Plant knowledge content is licensed or written by us; its source is a
  technical and legal question for the Architect and the Product Owner.

## Open questions

Answered:

- Q1 (Product Owner): R2 (business) is **not** in the first public release. The
  model only keeps room for it (ADR 0002).
- Q3 (Architect): two people complete the same task offline → every action is
  kept and the state follows fixed rules, with no conflict dialog
  (ADR 0004).
- Q4 (Product Owner): the free/paid split is out of scope for now.
- Q5 (Product Owner): editors cannot delete; they archive. The owner deletes,
  and only from the archive, for every entity.
- Q6 (Product Owner): the UI word for the unit of care is "bed".

Open:

- Q2 (Product Owner): sources, regions and languages for plant knowledge. The
  app stores region-neutral values (frost dates, minimum temperature in °C), not
  a regional hardiness zone (ADR 0005),
  so the answer changes only the data import.
