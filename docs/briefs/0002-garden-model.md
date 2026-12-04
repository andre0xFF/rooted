# Brief 0002: Garden model — plots, beds and care by bed

Status: draft (Brief stage)

Related: [user stories and acceptance criteria](0002-garden-model-stories.md),
[flows, screens and states](0002-garden-model-flows.md).

## Problem

Plant-care apps such as Planta are good at two things: they remind you when a
plant needs care, and they tell you how to care for it. They model the world
as **one plant at a time**. That works for houseplants. It breaks for a
vegetable garden:

- A raised bed holds 6 to 30 plants of several crops. You water the bed, not
  each plant. A per-plant app creates one reminder per plant, so a 4-bed garden
  produces 40+ near-identical reminders a day, and the grower stops reading them.
- Growers think in places (plot, bed, row, container group) and in seasons
  (what goes in this bed after the garlic comes out). A flat plant list has no
  place and no history.
- Gardening businesses (market gardens, garden-maintenance services) look after
  many sites and need to split work between people. A personal plant list has no
  sites, clients or assignees.

Rooted keeps what per-plant apps do well (care reminders and plant knowledge)
and moves the core model up one level: **a bed holds many plantings, and care
happens on a bed or a group, with per-plant care as the exception.**

## Core model (behavioural, not technical)

```mermaid
flowchart TD
  G[Garden<br/>home garden or business account] --> S[Site<br/>a physical location; a client's garden for businesses]
  S --> P[Plot<br/>an area: backyard, allotment no. 12, field A]
  P --> B[Bed<br/>raised bed, row, in-ground bed, container group]
  B --> PL[Planting<br/>a crop or variety, a count, a date, a stage]
  GR[Group<br/>a saved set of beds and/or plantings across places] -.-> B
  GR -.-> PL
  CP[Care plan<br/>repeating care: water, feed, prune, check pests] --> B
  CP --> GR
  CP --> PL
  CP --> T[Task<br/>one dated to-do, shown as a reminder]
  K[Plant knowledge<br/>care needs, spacing, timing, pests] -.suggests.-> CP
```

Terms used in every Rooted doc:

| Term      | Meaning                                                                                                                                                   |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Garden    | The top-level account space. A home grower has one. A business has one per business.                                                                      |
| Site      | A physical location with one climate (frost dates, hardiness zone). Home growers usually have one site, which the app creates and hides until a 2nd site. |
| Plot      | A named area inside a site. Optional: a bed can sit directly in a site.                                                                                   |
| Bed       | The unit of care. Any growing space that is cared for as one: raised bed, row, in-ground bed, greenhouse bench, a group of pots.                          |
| Planting  | One crop or variety in one bed: plant, variety, count or area, date sown or planted, stage (planned, sown, growing, harvesting, finished).                |
| Group     | A saved, named set of beds and/or plantings that are not in the same place, for example "all tomatoes" or "balcony pots". Used to target care.            |
| Care plan | A repeating care action (water, feed, prune, pest check, harvest, custom) on a bed, a group or a planting.                                                |
| Task      | One dated instance of a care plan, or a one-off to-do. A task can be assigned to a person (business).                                                     |
| Knowledge | Plant, pest and seasonal guidance, shown in context of the grower's own beds and site.                                                                    |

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
(sites, assignees) so that it does not need a redesign later.

## Success measures

Measured in moderated usability tests (5 participants per persona, before
release) and from product analytics (after release).

| Id  | Measure                                                                                                       | Target           |
| --- | ------------------------------------------------------------------------------------------------------------- | ---------------- |
| SM1 | Time for a new P1 user to create a site, 2 beds and 6 plantings                                               | ≤ 5 min (median) |
| SM2 | Reminders on the Today list for a garden of 4 beds and 20 plantings with default care plans, on a typical day | ≤ 6 items        |
| SM3 | Taps to mark watering of a whole bed as done, from the Today list                                             | 1 tap            |
| SM4 | Share of due tasks completed or skipped (not ignored) within 24 h, weeks 2 to 6 after sign-up                 | ≥ 60 %           |
| SM5 | P2/P3 participants who can assign a day's tasks to a helper and the helper finds them, without help           | ≥ 4 of 5         |
| SM6 | Participants who answer "what can I plant in this bed now?" correctly using only the app                      | ≥ 4 of 5         |
| SM7 | 4-week retention of users who created at least 1 bed                                                          | ≥ 35 %           |

## Scope

First release (R1), aimed at P1:

- Sites, plots, beds and plantings, with a visual list per site.
- Care plans on a bed, a group or a planting; plant knowledge suggests defaults.
- A Today list that rolls up tasks per bed or group, with complete, skip and
  snooze; per-planting exceptions.
- Reminders (one daily digest notification, plus per-task notification opt-in).
- Plant knowledge pages in context: care needs, spacing, days to harvest,
  common pests, what fits this bed now (season and frost dates of the site).
- Season history per bed: what grew there, when, and harvest notes.
- Harvest log per planting (amount and date).
- Complete and view tasks without a connection; changes sync later.

Second release (R2), aimed at P2 and P3:

- Several sites per garden, with a client name and contact per site.
- Team members, roles (owner, member) and task assignment.
- A per-site visit view and a visit summary that can be shared with a client.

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
- A2: The site's location gives frost dates and a hardiness zone good enough for
  "what to plant now" guidance; the user can override them.
- A3: One daily digest is preferred to one notification per task.
- A4: For home growers the "garden" and "site" levels are hidden until a second
  site exists, so the model costs them nothing.
- A5: Plant knowledge content is licensed or written by us; its source is a
  technical and legal question for the Architect and the Product Owner.

## Open questions

- Q1 (Product Owner): Is R2 (business) in scope for the first public release,
  or only the model must be ready for it?
- Q2 (Product Owner): Which regions and languages does plant knowledge cover at
  launch? This sets the knowledge content effort.
- Q3 (Architect): Offline completion of tasks is a requirement. What is the
  conflict behaviour when two people complete the same task offline?
- Q4 (Product Owner): Free vs paid split. Assumed out of scope for this brief.
