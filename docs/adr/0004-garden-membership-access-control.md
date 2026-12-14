# 0004: Gardens own data; access is a role per account

Status: accepted

## Context

This slice has one user per garden, but spec 0002 product decisions 7–9 fix what comes
next: a garden is shared with other accounts as owner, editor or viewer, and a
garden can later be public. The walking skeleton must not make those harder.
WS-48 requires that another account cannot see a garden, or learn it exists.

## Options

1. **Owner column only** (`gardens.account_id`), checks as
   `where account_id = :me`. Simplest now. Sharing would change every query.
2. **Membership table with roles from day one**, and one `authorize` function
   that every garden-scoped use case calls first.
3. **Database row-level security.** Strong, but splits rules between SQL
   policies and code and is harder to test per criterion.

## Decision

Option 2.

- Every plot and planting carries `garden_id`. Plantings copy it from their
  plot, enforced by a composite foreign key.
- `garden_members(garden_id, account_id, role)` grants access. Creating a
  garden writes an `owner` row in the same transaction.
- `authorize(accountId, gardenId, action)` reads that row and checks one
  role-to-action table. Missing row or forbidden action → 404.
- `gardens.owner_account_id` is kept as well, only to enforce WS-12 (names
  unique per owner) as a database constraint.
- No visibility column yet. Public visibility later adds the column and one
  rule in `authorize`.

## Consequences

- Sharing adds rows and screens, not new access logic.
- WS-12 says "unique per account". With sharing, an account will see gardens
  it does not own, so the rule should read "unique among the gardens you own".
  Raised on AXFF-163 for the sharing slice; this slice behaves the same either
  way.
- Two copied columns (`plantings.garden_id`, `gardens.owner_account_id`) must
  be kept right; constraints do that.
