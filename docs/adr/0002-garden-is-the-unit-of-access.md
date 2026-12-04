# 0002: The garden is the unit of ownership and access

Status: proposed

## Context

The garden model brief
([PR #15](https://github.com/andre0xFF/rooted/pull/15)) describes the places
as Garden (account space) → Site → Plot → Bed → Planting, with team roles
"owner" and "member" at the account-space level (TEAM-001). Release 1 (R1) is
for home growers; release 2 (R2) adds sites, clients and teams. The model must
support R2 without a redesign.

The walking-skeleton brief on `main`
([briefs/0002-walking-skeleton.md](../briefs/0002-walking-skeleton.md)) already
has accepted product decisions that touch the same model:

- Decision 2: no account types, no company or team accounts.
- Decision 7: people work together by sharing a garden. Access is given per
  garden, per account.
- Decision 9: roles on a garden are owner, editor and viewer.
- A business models each client site as one garden.

The two briefs use the same words for different things. "Garden" is a place in
one and an account space in the other. "Plot" is the unit of care in one and an
area that holds beds in the other.

## Options

**A. Workspace above sites.** Add an account space (the brief's "Garden") that
owns sites. Team members get a role on the workspace and are then limited to
some sites. This matches TEAM-001 word for word. It breaks decision 2. Access
then has two layers (workspace role and site assignment), and every check must
read both. Every home grower gets a workspace that they never see.

**B. The garden is the site and the access boundary.** A garden is one place
with one climate and one location. All data belongs to exactly one garden.
Access is a role per account per garden (decisions 7 and 9). A business is an
account that has a role on many gardens. A team is the set of accounts with
roles on those gardens. A client is a set of contact fields on the garden, plus
an optional viewer role.

**C. Both.** An optional workspace with garden roles below it. Two ways to
grant access means two code paths to test and to keep secure.

## Decision

Option B.

Domain names, used in code and in technical docs:

| Domain name | Walking-skeleton term | Garden-model brief term   | Meaning                                                                  |
| ----------- | --------------------- | ------------------------- | ------------------------------------------------------------------------ |
| Garden      | Garden                | Site                      | One place with one location, climate and time zone. The access boundary. |
| (none)      | (none)                | Garden (account space)    | Not an entity: "all gardens this account has a role on".                 |
| Area        | (none)                | Plot                      | Optional named area that holds beds.                                     |
| Bed         | Plot                  | Bed                       | The unit of care.                                                        |
| Planting    | Planting              | Planting                  | One crop in one bed.                                                     |
| Group       | (none)                | Group                     | A named set of beds and plantings in the same garden.                    |
| Role        | Role                  | Team role (owner, member) | An account's role on one garden: owner, editor or viewer.                |

Rules:

1. Every stored record has a `gardenId`, also when its parent already gives
   it. One lookup (`Role` for `accountId` + `gardenId`) decides access, and
   sync can scope data by garden.
2. A group holds only beds and plantings of its own garden. Care across two
   gardens is not a use case in the brief, and a cross-garden group would need
   two access checks.
3. "All sites" (SITE-002) is a query over every garden where the account has a
   role. The site switcher is a garden switcher. It shows when the account has
   a role on 2 or more gardens (SITE-002, SITE-003). A home grower with one
   garden goes straight into it, so the brief's assumption A4 holds.
4. Permissions are one table in the domain (role × action → allowed). R1
   uses only the owner role.
5. The domain names do not decide the UI words. Decision 4 says the UI calls
   the unit of care a "plot"; the garden-model brief calls it a "bed". That
   choice belongs to the Product Owner. Code keeps `Bed` either way.

## Consequences

- No new entity is needed for R2 teams or clients. R2 adds client fields on
  `Garden` and the sharing screens that decision 7 already plans.
- To invite a helper to 25 client gardens, the owner needs a "share several
  gardens at once" action. It creates 25 roles. R2 must design this screen.
- TEAM-001 must change: "member" becomes "editor", and "sees assigned sites"
  becomes "has a role on those gardens". Decision 9 lets an editor delete beds
  and plantings, but TEAM-001 does not. The Product Owner picks one rule; it is
  one row in the permission table, not a model change.
- If billing per business later needs a workspace, add it for billing only.
  Access stays per garden. That change would supersede this ADR in part.
- The walking-skeleton build names its "plot" entity `Bed` in code and gives
  every record a `gardenId`, so this feature extends it with no migration.
