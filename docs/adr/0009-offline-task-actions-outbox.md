# 0009: Offline task actions: a local cache and an outbox of create-only records

Status: proposed. Supersedes in part
[ADR 0005](0005-online-only-sync-and-idempotent-saves.md): the server is no
longer the only store on the client.

## Context

The garden model (brief 0003) must work in a garden with weak signal
(OFF-001 to OFF-004):

- Read offline: the Today list, bed screens, and the last 12 months of history.
- Write offline: complete, skip and snooze tasks, add notes, log harvests.
- Creating beds and plantings offline is not required (OFF-004).
- Pending changes sync without user action (OFF-003).

ADR 0005 is online only. It already makes creates repeatable: the client makes
the id, and `PUT …/:id` with `If-None-Match: *` creates at most one item.
ADR 0006 puts every platform need behind a host port, and the native host app
does not exist yet.

## Options

**A. A local-first database with a sync engine** (CRDT documents such as
Automerge or Yjs, or an engine such as PowerSync, ElectricSQL or Replicache).
Offline works for every write. But no engine has a Lynx SDK, most need a
specific server database setup, CRDT schemas are hard to migrate, and a generic
merge cannot express "done beats skipped"
([ADR 0010](0010-concurrent-task-completion.md)).

**B. Keep the server as the authority, and add a read cache and an outbox for
a short list of offline writes.** Every offline write is the create of a new,
append-only record, so ADR 0005's create-only `PUT` makes it safe to resend.

**C. Stay online only.** Fails OFF-001 to OFF-003.

## Decision

Option B.

1. **Offline writes are creates only.** Complete, skip, snooze and undo each
   create a task action. Notes and harvests are records too. Each has an id
   that the client makes when the user acts, and a device time `occurredAt`.
   Nothing is edited or deleted offline, so there is nothing to merge field by
   field. Each record type has an `offlineAllowed` flag; the UI uses it to show
   "Needs a connection" for every other action (OFF-004).
2. **Outbox.** The client stores each offline write in its local store and
   shows it at once with "Not synced yet" (OFF-002). It sends the writes in
   order with `PUT …/:id` and `If-None-Match: *` when the app starts, when the
   network comes back, and every 60 s while writes wait. A write leaves the
   outbox only when the server answers with success or a rejection (OFF-003).
3. **Same rules on both sides.** The client applies a write to its cached data
   with the same pure functions in `shared/` that the server uses (task state,
   next due date).
4. **Rejection.** When the server rejects a write (for example the role was
   removed), the client removes it, reloads the garden, and shows "1 change
   couldn't be saved" with the reason. A change is never lost without a
   message.
5. **Read cache: one snapshot per garden.** `GET /api/gardens/:id/snapshot`
   returns everything that OFF-001 needs: areas, beds, plantings, groups, care
   plans, open tasks, and 12 months of history. It has an `ETag`, so a garden
   with no changes costs one `304`. The client fetches the snapshots after its
   outbox is empty: at start, when the network comes back, and when a screen
   opens.
6. **Clock.** The server clamps `occurredAt` to the range from 30 days before
   it receives the write to the time it receives it.
7. **Ports.** `LocalStore` (snapshots and outbox) and `Notifier` (local
   notifications) are host ports, as in ADR 0006. The web host page uses
   IndexedDB and web notifications. The native host app uses its own storage
   and notifications. Tests use in-memory fakes.

## Consequences

- No sync engine, no idempotency table and no change feed. The cost is that a
  snapshot sends a whole garden. Gardens are small (tens of beds, hundreds of
  tasks; photos are links), so this is acceptable. If snapshots get large, a
  change feed replaces step 5.
- Adding a write to the offline list needs a conflict rule first
  (ADR 0010). Creating beds and plantings stays online until a brief asks for
  it offline.
- Until the native host app has `LocalStore` and `Notifier`, the Lynx bundle
  works online only and has no digest. Offline is proven on the web bundle
  (e2e with the browser set offline). The host-app work must add both ports
  before R1 can ship.
