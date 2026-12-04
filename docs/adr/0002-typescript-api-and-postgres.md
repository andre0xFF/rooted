# 0002: TypeScript API server with PostgreSQL

Status: accepted

## Context

The walking skeleton needs a server: accounts, sign-in codes, sessions, and
gardens, plots and plantings shared by the web and Lynx bundles
([technical spec](../design/0002-walking-skeleton-tech.md)). The sign-in rules
in WS-01 – WS-06 are exact (30 s resend, 5 sends per hour, 5 tries per code,
only the newest code works). Garden sharing comes next, so access checks must
be easy to extend. Tests must run in `just ci` with no external services.

## Options

1. **Backend-as-a-service (Supabase, Firebase).** Auth, database and access
   rules out of the box. But the built-in email-code flows do not offer a
   per-code try limit or "only the newest code works", and the rules for
   access sit in a second language (SQL row policies or Firebase rules)
   that is harder to test by criterion id. Lynx `fetch` and storage also
   differ from the browser, so their client SDKs are not a safe fit.
2. **Our own TypeScript API (Hono on Node) with PostgreSQL.** Full control of
   the rules, one language with the client, `shared/` rules used on both sides.
   We run one small service.
3. **Our own API with SQLite.** Simplest to run on one machine, but a single
   writable file ties us to one instance and makes managed backups harder.

## Decision

Option 2. A Hono app on Node serves the web host page, the bundles and
`/api`. Data is in PostgreSQL, accessed with plain SQL through a small `Db`
port (`query(text, params)`). Migrations are plain SQL files applied in
order at start-up. Tests use **PGlite** (PostgreSQL compiled to WebAssembly,
in-process), so `just test` runs real PostgreSQL SQL with no Docker or
service container.

No ORM: six tables do not need one, and SQL stays visible in reviews.

## Consequences

- We own security-sensitive code (codes, sessions). ADR 0003 keeps it small,
  and the api test level covers it by criterion.
- We operate one Node service and one managed PostgreSQL. Hosting is chosen
  with the first deploy task.
- PGlite and server PostgreSQL can differ in extensions and concurrency.
  We use no extensions, and the e2e tests also run on PGlite, so a
  production smoke test after the first deploy stays necessary.
