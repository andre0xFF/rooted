# 0003: Offline with a read cache and an outbox of idempotent commands

Status: proposed

## Context

R1 must work in a garden with weak signal (OFF-001 to OFF-004):

- Read offline: Today list, bed screens, and the last 12 months of history.
- Write offline: complete, skip and snooze tasks, add notes, log harvests.
- Creating beds and plantings offline is not required (OFF-004).
- Pending changes sync without user action (OFF-003).

The walking skeleton is online only (its decision 3), but it already needs
"at most one saved item" when a save is retried (WS-45).

The app is one Lynx codebase. The web bundle can use IndexedDB. The Android and
iOS bundles need a native storage module in a host app, which does not exist
yet ([architecture.md](../architecture.md#mobile-builds)).

## Options

**A. A local-first database with a sync engine** (CRDT documents such as
Automerge or Yjs, or a hosted engine such as PowerSync, ElectricSQL or
Replicache). It gives offline for every write. It costs a lot: we need a
specific backend database, there is no Lynx SDK, CRDT schemas are hard to
migrate, and a generic merge cannot express our rule "done beats skipped"
([ADR 0004](0004-concurrent-task-completion.md)). Queries across gardens
(the "All sites" Today list) get harder.

**B. The server is the authority. The client keeps a read cache and an outbox
of commands.** Each write is a command with an id that the client makes. The
server applies a command id at most once. A short allow-list of commands can
run offline. All other commands need a connection.

**C. Online only.** Fails OFF-001 to OFF-003.

## Decision

Option B.

1. **Commands.** Every write is
   `{ commandId, type, gardenId, payload, occurredAt, accountId }`.
   `commandId` is a UUIDv7 that the client makes. `occurredAt` is the device
   time of the user action.
2. **Idempotency.** The server stores each applied `commandId` with its
   result. A repeated command returns the stored result and changes nothing.
   This also gives WS-45 (no duplicates) online.
3. **Offline allow-list.** `CompleteTask`, `SkipTask`, `SnoozeTask`,
   `UndoTaskAction`, `AddNote` and `LogHarvest` can be queued offline. Each
   command type has an `offlineAllowed` flag. The UI uses this flag to show
   "Needs a connection" and disable the action (OFF-004).
4. **Optimistic apply.** The client applies a queued command to its local data
   with the same domain function that the server uses. The result shows at
   once with "Not synced yet" (OFF-002).
5. **Outbox.** Commands wait in the local store and are sent in order when the
   app is online: at start, when the network comes back, and every 60 s while
   commands wait. A command leaves the outbox only when the server accepts or
   rejects it (OFF-003).
6. **Rejection.** When the server rejects a command (for example the role was
   removed or the garden was deleted), the client removes it, reloads the
   data, and shows "1 change couldn't be saved" with the reason. A change is
   never lost without a message.
7. **Pull.** The server gives each change a sequence number per garden. The
   client asks for "changes since my cursor" per garden. Deletions come as
   tombstones. The cache keeps the data that OFF-001 needs: all live places,
   plantings, plans and open tasks, and 12 months of history.
8. **Clock.** The server clamps `occurredAt` to the range from 30 days before
   receipt to the time of receipt. A device clock that is far in the future
   can not move a due date into the future.
9. **Ports.** `LocalStore` (cache and outbox) and `SyncApi` are ports of the
   domain core. Adapters: IndexedDB for web, a native store for Android and iOS,
   and an in-memory store for tests.

## Consequences

- The client and the server must run the same command logic. The domain core
  is plain TypeScript with no I/O, so the server can use it as a library. This
  points the walking-skeleton technical spec to a TypeScript server. A server in
  another language would need a second copy of the rules and shared test
  fixtures.
- Offline writes are few, small and mostly append-only, so the outbox stays
  short and conflicts have clear rules (ADR 0004).
- Adding a command to the allow-list later needs a conflict rule first. Bed and
  planting creation stay online until a brief asks for them offline.
- Until the Lynx host app has a native storage module, the Android and iOS
  bundles use the in-memory store. Offline then works only on the web bundle.
  The host-app work must add the native store before R1 can ship.
