# 0005: Online-only sync and idempotent saves

Status: accepted. Superseded in part by [ADR 0009](0009-offline-task-actions-outbox.md) (offline task actions).

## Context

Data saved on one client must show on the other after sign-in or refresh
(WS-40, WS-41). Offline editing is out (brief decision 3). A double press or a
retry after a failed save must not create two items (WS-45).

## Options

- **Sync:** a sync engine with a local store (offline-first), server push
  (WebSocket), or load from the server each time a screen opens.
- **Duplicates:** an idempotency-key table on the server, or client-generated
  ids with create-only `PUT`.

## Decision

- The server is the only store. Each screen loads its data when it opens and
  after each save. A small in-memory cache only fills headers with names
  already known; it is cleared on sign-out.
- Creates use a UUID made by the client when the form opens:
  `PUT /…/:id` with `If-None-Match: *`. If the id already exists in that
  garden the server returns the stored item. Edits and deletes are naturally
  repeatable.

## Consequences

- No local database, no conflict resolution, no push channel. Another
  client's changes show on the next screen open or Try again, which is what
  the spec asks for.
- No idempotency table to clean up; the item's own id is the key.
- When offline editing or live updates are needed, this ADR is superseded.
  Client-generated ids already help an offline design later.
