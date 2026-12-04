# 0008: No account space above the garden

Status: proposed

## Context

[ADR 0004](0004-garden-membership-access-control.md) makes the garden the
owner of all data, with access as a role per account (owner, editor, viewer).
The garden model (brief 0003) adds areas, groups, care plans and tasks, and it
must leave room for release 2 (R2): businesses with many client sites, helpers
and clients. Its first draft put an account space ("Garden") with "Sites"
below it, and team roles at the account-space level. Walking-skeleton decision
2 says there are no company or team accounts.

The walking skeleton first used "plot" for the unit of care. Brief 0003 uses
"bed" for it and "area" for an optional part of a garden that holds beds.

## Options

**A. Workspace above gardens.** Team members get a role on the workspace and
are limited to some gardens. This breaks decision 2. Access then has two layers
(workspace role and garden assignment), and every check must read both. Every
home grower gets a workspace that they never see.

**B. No level above the garden.** A garden is one place with one location,
climate and time zone (one client site for a business). A business is an
account with a role on many gardens. A helper is an account with an editor
role on those gardens. A client is a set of contact fields on the garden, plus
an optional viewer role.

**C. Both.** An optional workspace with garden roles below it. Two ways to
grant access means two code paths to test and to keep secure.

## Decision

Option B. ADR 0004 stays as it is; this ADR adds the rules for the garden
model.

1. The hierarchy is Garden → Area (optional) → Bed → Planting. `Bed` is the
   unit of care in code and in the UI. "Plot" in ADRs 0002 and 0004 means bed.
2. Every new table (areas, groups, care plans, tasks, task actions, notes,
   harvests) has a `garden_id`, so one `authorize` call covers it.
3. A group holds only beds and plantings of its own garden. Care across two
   gardens is not a use case, and a cross-garden group would need two access
   checks.
4. "All gardens" (SITE-002) is a query over every garden where the account has
   a role. The garden switcher shows when there are 2 or more such gardens
   (SITE-002, SITE-003).
5. The delete rule of brief 0003 (BED-022) is one more action in the ADR 0004
   role table: `delete` (delete an archived garden, area, bed or planting) is
   owner only. Archive and restore are `edit_content` for areas, beds and
   plantings, and `manage_garden` for the garden.

## Consequences

- R2 needs no new entity for teams or clients: client fields on `gardens`, the
  sharing screens that decision 7 plans, and "share several gardens in one
  step" (TEAM-001), which writes one role per garden.
- If billing per business later needs a workspace, it is added for billing
  only. Access stays per garden, and that change supersedes this ADR in part.
- The walking skeleton names its table `beds`, not `plots`, so the garden model
  extends it with no rename migration.
