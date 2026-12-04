# Technical spec 0002: Walking skeleton

Status: draft

Spec: [specs/0002-walking-skeleton.md](../specs/0002-walking-skeleton.md) ·
Brief: [briefs/0002-walking-skeleton.md](../briefs/0002-walking-skeleton.md) ·
Flows and screens: [design/0002-walking-skeleton.md](0002-walking-skeleton.md)

Reader: the developer who builds the walking skeleton, and the reviewer who
checks the build against the spec. The spec's acceptance criteria (`WS-xx`)
are the source of truth for behaviour. This document says how the system meets
them. When the two disagree, the spec wins and this document must be fixed.

Decisions with real alternatives are in ADRs:
[0002](../adr/0002-typescript-api-and-postgres.md) backend and storage,
[0003](../adr/0003-email-code-sign-in-and-sessions.md) sign-in and sessions,
[0004](../adr/0004-garden-membership-access-control.md) data ownership and access,
[0005](../adr/0005-online-only-sync-and-idempotent-saves.md) sync and duplicate-safe saves,
[0006](../adr/0006-host-bridge-and-in-app-router.md) client platform bridge and routing,
[0007](../adr/0007-test-levels-and-web-e2e.md) test levels.

## 1. System overview

```mermaid
flowchart LR
  subgraph Clients["One Lynx codebase (src/)"]
    W["web bundle<br/>in web host page<br/>(lynx-view)"]
    N["lynx bundle<br/>in Android/iOS host app"]
  end
  subgraph Server["Rooted server (server/)"]
    H["HTTP adapter<br/>(Hono)"] --> U["Use cases"]
    U --> D["Domain rules<br/>(shared/)"]
    U --> R[("PostgreSQL")]
    U --> M["Mailer port"]
  end
  M --> P["Email provider<br/>(Postmark)"]
  W -- "/api, session cookie" --> H
  N -- "https://…/api, bearer token" --> H
```

- **One server**, one Node process. It serves the web host page, the web
  bundle and the JSON API under `/api`. The web client is same-origin with the
  API, so it needs no CORS.
- **The server is the only source of truth.** Clients hold no durable data
  except the session token on native (§4.5). There is no offline mode (brief
  decision 3).
- **Shared rules.** Field rules, error texts, sort order and route parsing live
  in `shared/`, a pure TypeScript folder with no platform imports. The client
  uses them for instant feedback. The server uses them as the authority.

### Repository layout (target)

| Path                                 | Contents                                                                                |
| ------------------------------------ | --------------------------------------------------------------------------------------- |
| `shared/`                            | Pure TS: field rules and error texts, name sort, route table, API types.                |
| `server/domain/`, `server/usecases/` | Use cases (request code, sign in, gardens, beds, plantings) and the `authorize` policy. |
| `server/ports/`                      | Interfaces: `Db`, `Mailer`, `Clock`, `Random`.                                          |
| `server/adapters/`                   | `pg` and PGlite `Db`; Postmark and file-outbox `Mailer`; Hono HTTP routes.              |
| `server/migrations/`                 | Plain SQL files `NNNN_name.sql`, applied in order at start-up.                          |
| `src/`                               | Lynx app: screens, components, router, API client, host bridge adapters.                |
| `src/ui/tokens.ts`                   | Design tokens (§8).                                                                     |
| `web/`                               | Web host page: `index.html` and `host.ts` (mounts `<lynx-view>`, bridge).               |
| `e2e/`                               | Playwright tests against the web bundle (§9).                                           |

One `package.json` stays. `server/` and `shared/` get their own `tsconfig`
projects referenced from the root, so `tsc -b` checks all of them.

## 2. Data model

All data that a user creates **belongs to a garden**. Access to a garden is
**granted per account** through a membership row with a role. This slice
creates only `owner` rows, but the shape is the one that garden sharing needs
([ADR 0004](../adr/0004-garden-membership-access-control.md)).

```mermaid
erDiagram
  accounts ||--o{ sessions : has
  accounts ||--o{ garden_members : "has role on"
  gardens ||--o{ garden_members : "grants role to"
  gardens ||--o{ beds : contains
  beds ||--o{ plantings : contains
  accounts {
    uuid id PK
    text email "lower-case, unique"
    timestamptz created_at
  }
  sign_in_codes {
    uuid id PK
    text email "lower-case"
    bytea code_hash "HMAC-SHA256"
    timestamptz created_at
    timestamptz expires_at
    int failed_attempts
    timestamptz consumed_at
  }
  sessions {
    uuid id PK
    uuid account_id FK
    bytea token_hash "SHA-256"
    timestamptz created_at
    timestamptz last_used_at
    timestamptz expires_at
  }
  gardens {
    uuid id PK "client-generated"
    uuid owner_account_id FK
    text name
    timestamptz archived_at "nullable"
    timestamptz created_at
    timestamptz updated_at
  }
  garden_members {
    uuid garden_id PK, FK
    uuid account_id PK, FK
    text role "owner | editor | viewer"
    timestamptz created_at
  }
  beds {
    uuid id PK "client-generated"
    uuid garden_id FK
    text name
    timestamptz archived_at "nullable"
    timestamptz created_at
    timestamptz updated_at
  }
  plantings {
    uuid id PK "client-generated"
    uuid garden_id FK
    uuid bed_id FK
    text plant_name
    date date_planted
    int quantity "nullable, 1..9999"
    timestamptz archived_at "nullable"
    timestamptz created_at
    timestamptz updated_at
  }
```

Constraints and indexes:

- `accounts.email` unique. Stored trimmed and lower-cased, so "ignoring case"
  (WS-02) is an equality check.
- `gardens`: unique `(owner_account_id, lower(name))` for WS-12.
- `beds`: unique `(garden_id, lower(name))` for WS-22.
- `garden_members.role` has a `check` constraint for `owner`, `editor`,
  `viewer`. Only `owner` is written in this slice.
- `beds.garden_id` and `plantings.bed_id` cascade on delete (WS-15, WS-25).
- **Archive, then delete** (WS-15, WS-25, WS-35; brief 0003 BED-022): archive
  and restore set or clear `archived_at`. A delete is allowed only when
  `archived_at` is set, and only for the owner. Archiving a garden or bed does
  not touch its children; lists and counts hide everything below an archived
  parent because an archived garden or bed cannot be opened. Lists and counts
  (`bedCount`, `plantingCount`) leave out archived rows. The name constraints
  still include archived rows, so an archived bed keeps its name.
  `plantings.garden_id` is copied from its bed and covered by a composite
  foreign key `(bed_id, garden_id) → beds(id, garden_id)`, so it can never
  disagree with the bed.
- `sign_in_codes`: index `(email, created_at desc)`. Rows older than 24 hours
  are deleted by a sweep at start-up and once an hour.
- `sessions.token_hash` unique.
- Names and plant names are stored trimmed. Length limits are enforced by the
  shared rules and by `check` constraints.
- No column for visibility yet. Every garden is private in this slice
  (decision 8). Visibility arrives as a `gardens.visibility` column and one
  extra clause in `authorize` (§5); nothing else changes.

`plantings.garden_id` and `gardens.owner_account_id` are deliberate copies.
The first lets every request check access with one membership lookup, at any
depth. The second makes WS-12 a database constraint instead of a race-prone
read-then-write check.

## 3. API

JSON over HTTPS. All paths are under `/api`. Every response has
`Cache-Control: no-store`. Errors have the body `{ "error": "<code>", ... }`.
The client maps error codes to the spec's copy; the server never sends UI text,
except the email.

| Method and path                                                             | Purpose                                                      | Criteria                   |
| --------------------------------------------------------------------------- | ------------------------------------------------------------ | -------------------------- |
| `POST /api/sign-in/code`                                                    | Send a code to `{ email }`                                   | WS-01, WS-03, WS-06        |
| `POST /api/sign-in`                                                         | Check `{ email, code }`, start a session                     | WS-02, WS-04, WS-05        |
| `POST /api/sign-out`                                                        | End the current session                                      | WS-08                      |
| `GET /api/me`                                                               | Current account `{ id, email }`, or 401                      | WS-07, WS-09               |
| `GET /api/gardens`                                                          | Gardens with a role, with `bedCount`                         | WS-13                      |
| `PUT /api/gardens/:gardenId`                                                | Create (if new id) or rename `{ name }`                      | WS-11, WS-12, WS-14, WS-45 |
| `GET /api/gardens/:gardenId`                                                | Garden with `bedCount`, `plantingCount`                      | WS-15, WS-46, WS-48        |
| `POST /api/gardens/:gardenId/archive` and `…/restore`                       | Archive or restore a garden                                  | WS-15                      |
| `DELETE /api/gardens/:gardenId`                                             | Delete an archived garden, its beds and plantings (owner)    | WS-15                      |
| `GET /api/gardens/:gardenId/beds`                                           | Beds with `plantingCount`                                    | WS-23                      |
| `PUT /api/gardens/:gardenId/beds/:bedId`                                    | Create or rename `{ name }`                                  | WS-21, WS-22, WS-24, WS-45 |
| `POST /api/gardens/:gardenId/beds/:bedId/archive` and `…/restore`           | Archive or restore a bed                                     | WS-25                      |
| `DELETE /api/gardens/:gardenId/beds/:bedId`                                 | Delete an archived bed and its plantings (owner)             | WS-25                      |
| `GET /api/gardens/:gardenId/beds/:bedId/plantings`                          | Plantings of the bed                                         | WS-33                      |
| `PUT /api/gardens/:gardenId/plantings/:plantingId`                          | Create or edit `{ bedId, plantName, datePlanted, quantity }` | WS-31, WS-32, WS-34, WS-45 |
| `POST /api/gardens/:gardenId/plantings/:plantingId/archive` and `…/restore` | Archive or restore a planting                                | WS-35                      |
| `DELETE /api/gardens/:gardenId/plantings/:plantingId`                       | Delete an archived planting (owner)                          | WS-35                      |

List endpoints return items that are not archived. `?archived=true` returns
only the archived items, for the Archived section (design A1).

Status codes:

| Code | Body `error`                                                  | Meaning                                                                           |
| ---- | ------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 400  | `invalid` with `fields: { name: "too_long", … }`              | A field rule failed. The client already checks; this is the backstop.             |
| 401  | `signed_out`                                                  | No valid session. The client clears its state and shows sign-in.                  |
| 401  | `code_not_accepted` / `too_many_tries`                        | WS-04 / WS-05.                                                                    |
| 404  | `not_found`                                                   | The resource does not exist **or** the account has no role on its garden (WS-48). |
| 409  | `name_taken`                                                  | Garden or bed name already used (WS-12, WS-22).                                   |
| 409  | `not_archived`                                                | Delete of an item that is not archived (WS-15, WS-25, WS-35).                     |
| 409  | `id_conflict`                                                 | A client-generated id belongs to another parent (§6.2).                           |
| 429  | `resend_too_soon` / `too_many_codes` with `retryAfterSeconds` | WS-06.                                                                            |
| 503  | `email_unavailable`                                           | The email provider did not accept the message (§4.2).                             |

- Lists come back **already sorted** with the shared comparators: names
  ignoring case (`localeCompare` with `sensitivity: "base"`); plantings by
  `datePlanted` descending, then plant name (WS-33).
- Dates are ISO `YYYY-MM-DD` strings with no time zone. The client fills the
  default "today" from the device clock (WS-31) and formats with the device
  locale.

## 4. Sign-in, email and sessions (WS-01 – WS-09, S5)

See [ADR 0003](../adr/0003-email-code-sign-in-and-sessions.md) for the
alternatives.

### 4.1 Request a code: `POST /api/sign-in/code`

1. Validate the email with the shared rule (WS-03). Normalise: trim, then
   lower-case.
2. In one transaction, read the newest code row for that email and the number
   of rows created in the last hour.
   - Newest row younger than 30 s → `429 resend_too_soon` (WS-06).
   - 5 rows in the last hour → `429 too_many_codes` with the minutes until the
     oldest of them is an hour old (WS-06).
3. Draw 6 digits with `crypto.randomInt(0, 1_000_000)`, zero-padded. Store
   `HMAC-SHA256(CODE_SECRET, email + ":" + code)`, `expires_at = now + 10 min`,
   `failed_attempts = 0`. The new row is now the newest, so every older code
   for that email stops working (WS-06) without an update.
4. Send the email through the `Mailer` port (§4.2).
5. Return `200` with `{ resendAvailableAt }`. **The response is the same
   whether or not an account exists** (WS-01). The server never looks at
   `accounts` in this request.

### 4.2 Sending the email

- The `Mailer` port has one method: `send({ to, subject, text, html })`.
- **Production adapter: Postmark**, transactional message stream, sending
  from a subdomain with SPF, DKIM and DMARC set. Postmark is chosen for
  delivery speed to the big inboxes, which is what S5 measures. The adapter is
  ~30 lines; switching to SES or Resend means one new adapter.
- **Test and local adapter: file outbox.** Writes each message as JSON to
  `ROOTED_OUTBOX_DIR`. API tests and e2e tests read the code from there. The
  server refuses to start when `NODE_ENV=production` and the outbox is
  configured.
- The email is sent **inside the request**. Step 3's row is committed only if
  the provider accepts the message; otherwise the request returns
  `503 email_unavailable` and the user can try again without using up one of
  their 5 sends. Postmark's API answers in well under a second, so a queue
  would add moving parts without gaining speed.
- Template (WS-01): subject "Your Rooted sign-in code"; the body shows the
  code, "This code expires in 10 minutes.", and "If you didn't ask for this,
  you can ignore this email.". Plain-text and HTML parts. The code is also the
  first thing in the plain-text part, so phone notifications show it and iOS
  and Android one-time-code autofill can pick it up.
- **S5** (≥ 95 of 100 within 60 s) is not provable in CI. It is measured by the
  timed test sign-ins the brief describes, against the deployed server. The
  server logs `code_sent` with the provider's message id so each test sign-in
  can be traced in Postmark's activity log.

### 4.3 Sign in: `POST /api/sign-in`

1. Validate the code: strip spaces; must be 6 digits.
2. In one transaction, lock the **newest** code row for the email
   (`select … for update`).
   - No row, row expired, row consumed, or `failed_attempts >= 5` → reject.
     When `failed_attempts >= 5` the error is `too_many_tries` (WS-05);
     otherwise `code_not_accepted` (WS-04).
   - Compare the HMAC with `timingSafeEqual`. Mismatch → `failed_attempts + 1`,
     and `too_many_tries` if that reaches 5, else `code_not_accepted`.
   - A code that is not the newest never matches, because only the newest row
     is checked (WS-04 case 4).
3. Match → set `consumed_at`; upsert the account by email (creates it on the
   first sign-in, WS-02); create a session (§4.4).
4. Return `{ account: { id, email }, isNew }` plus the session (cookie on web,
   token in the body on native; §4.5).

WS-04's four failure cases return the same error. Only WS-05 differs, as the
spec requires.

### 4.4 Sessions (WS-07, WS-08)

- Token: 32 random bytes, base64url. Only `SHA-256(token)` is stored.
- `expires_at = last_used_at + 30 days`. Each authenticated request that finds
  `last_used_at` older than 5 minutes moves both forward. This keeps writes
  low; the 30-day window is exact to within 5 minutes.
- Sign out deletes the session row and clears the cookie.
- Server-side sessions, not JWTs, so that sign-out ends the session at once
  and the later account-deletion slice can end every session of an account.

### 4.5 How each client carries the session

| Client      | Carrier                                                                                  | Where it is kept                                                                                                             |
| ----------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Web bundle  | Cookie `rooted_session`: `HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=30 days` | The browser. Lynx code never sees the token, so script injection cannot read it.                                             |
| Lynx bundle | `Authorization: Bearer <token>`                                                          | The host app's secure storage (iOS Keychain, Android Keystore-backed storage), through the `SecureStore` host module (§7.1). |

The server accepts either carrier and looks up the same `sessions` table.
For cookie requests, a mutating request must also carry
`X-Rooted-Client: web`; with `SameSite=Strict` and same-origin hosting this
blocks cross-site request forgery.

The client sends `X-Rooted-Client: web` or `native` on every call, and the
sign-in endpoint uses it to choose the carrier.

### 4.6 Client sign-in state

- On start, the app calls `GET /api/me`. Until it answers, the app shows the
  header only (same 300 ms rule as WS-42). 200 → Gardens or the requested
  route; 401 → sign-in (WS-07, WS-09).
- Any 401 `signed_out` from any call → clear the data cache, reset the router
  to `/sign-in` (§7.2).
- **Sign out (WS-08):** `POST /api/sign-out`, then clear the data cache, clear
  the stored token (native), and **replace** the navigation history with
  `/sign-in`. A back gesture lands on a guarded route; the guard sees no
  session and shows sign-in. The data cache is empty, so no garden data can
  show. The web host page also sets `Cache-Control: no-store` and reloads on a
  `pageshow` event with `persisted = true`, so the browser's back-forward
  cache cannot show an old page.
- The code screen's countdown uses `resendAvailableAt` from the server, so a
  page reload keeps the right remaining time.

### 4.7 App Store review sign-in

App reviewers cannot read our inbox. Proposal (needs product sign-off before
the first submission; nothing is built for it in this slice):

- One **review email**, a real inbox on our domain (for example
  `app-review@<our domain>`), set in server config. Requests to it send the
  email as usual, so WS-01 holds.
- While a **review window** is open (`REVIEW_SIGNIN_UNTIL`, a date set at each
  submission), the server also accepts one fixed **review code** for that
  email only. The code is stored as an HMAC in config and rotated every
  submission. It goes in the App Review notes.
- WS-04 to WS-06 still apply to the review email, with one change: failed
  tries count across the whole window, and after 20 the review code is turned
  off until an operator rotates it, with an alert. That caps a guessing attack
  at 20 in 1,000,000 per window.
- The review account holds only demo data and has no role on any real
  garden. Every other email behaves exactly as the spec says.

Rejected: a debug build flag (reviewers test the release build); a password
for the review account only (adds a second sign-in path to the UI).

## 5. Access control (WS-08, WS-09, WS-48)

See [ADR 0004](../adr/0004-garden-membership-access-control.md).

Every garden-scoped use case starts with one call:

```ts
authorize(accountId, gardenId, action): Promise<Role>  // throws NotFound
```

- `action` is one of `view`, `edit_content` (add, edit, archive and restore
  beds and plantings), `manage_garden` (rename, archive and restore the
  garden), `delete` (delete an archived garden, bed or planting),
  `manage_members` (later).
- It reads the account's row in `garden_members` and checks the action against
  one table:

  | Role   | view | edit_content | manage_garden | delete | manage_members |
  | ------ | ---- | ------------ | ------------- | ------ | -------------- |
  | owner  | yes  | yes          | yes           | yes    | yes            |
  | editor | yes  | yes          | no            | no     | no             |
  | viewer | yes  | no           | no            | no     | no             |

- **No row, or the action is not allowed → `NotFound` (404).** The server
  never says "forbidden" for a garden, so nobody learns that a garden id
  exists (WS-48). Later, when a role can see but not change, the sharing slice
  may answer 403 for a member, because members already know the garden exists.
- `GET /api/gardens` lists gardens joined through `garden_members` for the
  account. It never filters on `owner_account_id`.
- Every query below `authorize` is scoped by `garden_id` as well as by its own
  id, so a bed id from another garden returns 404 too.
- **Adding sharing** = insert `editor` / `viewer` rows. **Adding public
  visibility** = add `gardens.visibility` and one rule in `authorize`: `view`
  is also allowed when `visibility = 'public'`. No use case changes.
- The routes that need no session are only `POST /api/sign-in/code`,
  `POST /api/sign-in` and the static files. Everything else goes through a
  `requireSession` middleware.

## 6. Loading, errors and saves (WS-40 – WS-45)

See [ADR 0005](../adr/0005-online-only-sync-and-idempotent-saves.md).

### 6.1 Reading data

- Each list screen (and each pane in two-pane layout) loads its data with a
  `useResource(key, load)` hook. The hook is a small state machine, kept as a
  pure function so it can be unit-tested with fake timers:

  ```mermaid
  stateDiagram-v2
    [*] --> Waiting
    Waiting --> Loading: 300 ms, no answer
    Waiting --> Ready: answer
    Loading --> Ready: answer
    Waiting --> Failed: error other than 401
    Loading --> Failed: error, or 15 s since start
    Failed --> Waiting: Try again
  ```

  `Ready` renders empty or filled from the data. The empty state is never
  rendered before `Ready` (WS-42). The 15 s timeout is enforced by the hook
  with a timer, because Lynx `fetch` has no `AbortSignal`; a late answer after
  the timeout is ignored (WS-43).

- A small in-memory cache keyed by API path lets the header show a name it
  already knows (design: "The header shows the name that is already known").
  Every screen still fetches when it opens, so data saved on another client
  shows after opening or refreshing a screen (WS-40). There is no push or
  polling; the spec asks only for "after sign-in or refresh".
- The cache is cleared on sign-out and on any `signed_out` error (WS-08).

### 6.2 Saving data

- **Creates use client-generated ids.** When a create form opens, the client
  makes a UUID v4 for the new item. Submit sends `PUT …/:id` with the header
  `If-None-Match: *` ("create only"). If the id is new, the server creates the
  item. If the id already exists in the same garden, the request is a replay:
  the server returns the stored item and changes nothing. So a double press
  or a retry after a lost answer (WS-44) saves at most one item (WS-45). An id
  that exists in another garden returns `409 id_conflict`; the client then
  makes a new id and submits once more. (This only happens if the random
  source is weak; Lynx has no guaranteed `crypto.getRandomValues`, so the
  client falls back to `Math.random` when it is missing.)
- **Renames and edits** are `PUT` without that header and with the full new
  value, so repeating them is harmless. An edit of an item that no longer
  exists returns 404, and the client reloads the list.
- **Deletes** of an item that is already gone, in a garden the account can
  edit, return `204`, so a retried delete succeeds.
- While a save is in flight, the form's submit button is disabled and shows
  "Saving…"; fields are read only (WS-45). On failure (network error, 5xx, or
  15 s with no answer) the form stays open with its values and shows the
  WS-44 message. 400 and 409 `name_taken` show as field errors instead.
- After a save succeeds, the client reloads the affected list(s): the parent
  list and, for count changes, the list one level up. It does not patch its
  cache by hand. This keeps the sort order and the counts exactly as the
  server computes them (WS-13, WS-23, WS-34).

## 7. Client: host bridge, routing and layout

See [ADR 0006](../adr/0006-host-bridge-and-in-app-router.md).

### 7.1 Host bridge

Lynx code runs inside a host: the web host page (`web/`) or the native host
app. The app talks to the host only through three small ports. Each has a web
adapter, a native adapter and an in-memory fake for tests.

| Port                                                                                  | Web host                                                                                               | Native host                                                                                                                                     | Used for                     |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `Navigation`: `current()`, `push(path)`, `replace(path)`, `reset(path)`, `onBack(cb)` | Browser History API via a `nativeModulesMap` module in `web/host.ts`; `popstate` sent back as an event | In-memory stack in the app; system back (Android) and edge swipe (iOS) from the host app; deep links as the initial path                        | Routing, WS-08, WS-09, WS-46 |
| `SecureStore`: `get`, `set`, `remove`                                                 | Not used (cookie)                                                                                      | Keychain / Keystore module in the host app. In Lynx Explorer, which has no such module, an in-memory fallback (sign in again after each launch) | WS-07 on native              |
| `Viewport`: width in px, and changes                                                  | Host page listens to `resize` and calls `updateGlobalProps({ viewportWidth })`                         | Host app sets `viewportWidth` on start and on rotation                                                                                          | WS-47                        |

The app reads `viewportWidth` with ReactLynx `useGlobalProps()`. The API base
URL comes from `globalProps.apiBaseUrl` (native) or is `/api` (web).

The native host app does not exist yet (see
[architecture](../architecture.md#mobile-builds)). Until it does, the Lynx
bundle runs in Lynx Explorer with the fallbacks above.

### 7.2 Routes

A small in-app router (about 150 lines) in `src/router/`. The route table is in
`shared/routes.ts` so the server can serve the web host page for every app path.

| Path                             | Screen                                    | Needs session |
| -------------------------------- | ----------------------------------------- | ------------- |
| `/sign-in`                       | S1                                        | no            |
| `/sign-in/code?email=…`          | S2                                        | no            |
| `/gardens`                       | S3                                        | yes           |
| `/gardens/:gardenId`             | S4 (wide: S4 + S5, first bed selected)    | yes           |
| `/gardens/:gardenId/beds/:bedId` | S5 (wide: S4 + S5 with this bed selected) | yes           |

- **Guard (WS-09):** a route that needs a session, opened without one, is
  replaced by `/sign-in`. The originally requested path is kept and opened
  after sign-in. A signed-in user who opens `/sign-in` goes to `/gardens`.
- **Back (WS-46):** Bed → Garden → Gardens. On mobile each screen is a stack
  entry; on web each is a history entry. The header back link always goes to
  the parent route, not to "whatever was before", so a deep link still has a
  correct back target.
- **Not found (WS-48):** `/gardens/:id` and `/gardens/:id/beds/:id` render
  "Garden not found." with a link to Gardens when the API answers 404.
- Forms (F1–F3) and the confirmation (C1) are screen state, not routes. A
  reload closes them.

### 7.3 Layout (WS-47)

`useLayout()` returns `"stack"` when `viewportWidth < 768`, else `"split"`.
The Garden route renders either S4 alone (stack) or S4 and S5 side by side
(split). Switching width keeps the route, so a selected bed stays open
(design: "keeps the selected bed open as S5").

## 8. Design tokens

- **Location:** `src/ui/tokens.ts`. It is the only place where colour, spacing,
  type size and the minimum touch target are defined.
- It exports the semantic roles from the design: `surface`, `text`,
  `text-muted`, `primary`, `danger`, `focus`, `divider`, spacing `xs`, `s`,
  `m`, `l`, and `touchTarget = 44`.
- Components in `src/ui/` (Button, IconButton, ListRow, TextField, Dialog)
  apply tokens. Screens use those components and do not set colours or
  sizes themselves. An ESLint `no-restricted-syntax` rule flags hex colours
  outside `tokens.ts`.
- A unit test (WS-52) computes the contrast ratio of every text / background
  pair the tokens define. Interactive components set a minimum size of
  `touchTarget` (WS-51). In Lynx, `px` is a density-independent unit (dp on
  Android, pt on iOS), so 44 px is 44 pt.
- Text sizes use `rem`, so web text scaling applies (WS-55); see risk R2.

## 9. Test levels and the criteria map

See [ADR 0007](../adr/0007-test-levels-and-web-e2e.md). Four levels:

| Level         | What runs                                                                                                         | Where                        | Runner                        |
| ------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------- | ----------------------------- |
| **unit**      | Pure functions in `shared/`, `server/domain`, `src/` (rules, sort, router, state machine, tokens)                 | `*.test.ts` next to the code | Rstest, node                  |
| **api**       | Server use cases through HTTP (`app.request()`), real SQL on PGlite (in-memory Postgres), file outbox, fake clock | `server/**/*.test.ts`        | Rstest, node                  |
| **component** | Screens with the Lynx testing library, a fake API and fake host ports                                             | `src/**/*.test.tsx`          | Rstest, jsdom (current setup) |
| **e2e**       | The built web bundle in the web host page, a real server process on PGlite, file outbox                           | `e2e/*.spec.ts`              | Playwright, Chromium          |

Every test name starts with its criterion id, for example
`test('WS-04 api: wrong, expired, used and old codes get the same error', …)`.
One criterion can have tests at more than one level. `docs-check` must scan
`server/`, `shared/` and `e2e/` as well as `src/` (build task).

| Id    | Level(s) that prove it | Notes                                                                                                                                                          |
| ----- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WS-01 | api, component         | api: one outbox email, subject and body text, identical response for known and new email. component: code screen copy.                                         |
| WS-02 | api, e2e               | api: first code creates the account, case-insensitive match. e2e: email → code from outbox → empty Gardens.                                                    |
| WS-03 | unit, component        | unit: email rule. component: error text, API not called.                                                                                                       |
| WS-04 | api, component         | api: the four cases give `code_not_accepted`. component: message, field cleared.                                                                               |
| WS-05 | api, component         | api: 5 fails, then the correct code is refused. component: message.                                                                                            |
| WS-06 | api, component         | api (fake clock): 30 s, 5 per hour with minutes, older codes refused. component (fake timers): countdown, "Use a different email" fills the email.             |
| WS-07 | api, e2e               | api (fake clock): 29 days after last use → signed in; 30 days + 1 min → 401. e2e: reload stays signed in.                                                      |
| WS-08 | e2e, component         | e2e: sign out, browser back shows sign-in and no garden text. component: cache cleared, history reset.                                                         |
| WS-09 | unit, e2e              | unit: route guard. e2e: open `/gardens/<id>` signed out → sign-in.                                                                                             |
| WS-10 | component              |                                                                                                                                                                |
| WS-11 | api, component         |                                                                                                                                                                |
| WS-12 | unit, api, component   | unit: rules and texts. api: unique per owner ignoring case, same name in two accounts.                                                                         |
| WS-13 | api, component         | api: sort and `bedCount`. component: "1 bed" / "3 beds".                                                                                                       |
| WS-14 | api, component         | api: case-only rename allowed.                                                                                                                                 |
| WS-15 | api, component         | api: archive, restore, delete only when archived (`not_archived`), cascade, counts leave out archived. component: Archived section, confirmation copy, Cancel. |
| WS-20 | component              |                                                                                                                                                                |
| WS-21 | api, component         |                                                                                                                                                                |
| WS-22 | unit, api, component   |                                                                                                                                                                |
| WS-23 | api, component         |                                                                                                                                                                |
| WS-24 | api, component         |                                                                                                                                                                |
| WS-25 | api, component         | As WS-15, for a bed.                                                                                                                                           |
| WS-30 | component              |                                                                                                                                                                |
| WS-31 | unit, api, component   | unit (fake clock): default date is device today.                                                                                                               |
| WS-32 | unit, component        |                                                                                                                                                                |
| WS-33 | unit, component        | unit: planting comparator.                                                                                                                                     |
| WS-34 | api, component         |                                                                                                                                                                |
| WS-35 | api, component         | As WS-15, for a planting.                                                                                                                                      |
| WS-40 | api, e2e               | api: one account, a cookie session saves, a bearer session reads, and back. e2e: two browser contexts on the web bundle. See risk R1 for the Lynx bundle.      |
| WS-41 | e2e                    | Save, sign out, sign in, still there.                                                                                                                          |
| WS-42 | unit, component        | unit: state machine with fake timers.                                                                                                                          |
| WS-43 | unit, component        | unit: 15 s timeout, error kinds. component: copy, Try again reloads.                                                                                           |
| WS-44 | component              | Fake API fails; values kept, list unchanged.                                                                                                                   |
| WS-45 | api, component         | api: same `PUT` twice → one row; retry after failure. component: "Saving…", double press sends one request.                                                    |
| WS-46 | component, e2e         |                                                                                                                                                                |
| WS-47 | component, e2e         | component: `viewportWidth` 767 vs 768. e2e: two window sizes, first bed selected.                                                                              |
| WS-48 | api, e2e               | api: account B gets 404 on every garden, bed and planting path of A. e2e: "Garden not found."                                                                  |
| WS-50 | component, manual      | component: every interactive element has an accessibility label. manual: VoiceOver and TalkBack pass (risk R1).                                                |
| WS-51 | unit, component        | unit: `touchTarget = 44`. component: interactive components apply it.                                                                                          |
| WS-52 | unit                   | Contrast of every token pair.                                                                                                                                  |
| WS-53 | e2e                    | Keyboard-only first-run flow; Escape returns focus. Depends on risk R2.                                                                                        |
| WS-54 | component, e2e         |                                                                                                                                                                |
| WS-55 | e2e, manual            | e2e: 160 px viewport at 2× zoom (WCAG reflow method). manual: system text size on device. Depends on risk R2.                                                  |

## 10. Risks and checks for the build

- **R1. No Lynx host app and no device in CI.** The spec says each criterion
  passes on the web bundle and on the Lynx bundle. Automated tests run the
  shared code in jsdom and the web bundle in Chromium. The Lynx bundle on a
  device is checked by hand in Lynx Explorer before the slice is marked
  shipped, with a written checklist in the PR (WS-07, WS-40, WS-46, WS-47,
  WS-50, WS-51, WS-55). Raised on AXFF-163 for product agreement.
- **R2. Lynx web keyboard focus and text scaling.** WS-53 and WS-55 depend on
  how Lynx web-core exposes focus, `tabindex` and `rem` scaling. The first
  build task is a one-day spike: a button, a field and a dialog in the web
  bundle, driven by Playwright with the keyboard and at 2× zoom. If it fails,
  we raise it before building screens.
- **R3. Lynx `fetch` details.** Lynx `fetch` has no `credentials` or
  `AbortSignal`. The design does not depend on either: the web bundle relies on
  the browser sending same-origin cookies, native uses a bearer header, and
  timeouts are timers in `useResource`.
- **R4. Email delivery (S5).** Depends on the sending domain's SPF, DKIM and
  DMARC records and on Postmark account approval. Both need a human with DNS
  and billing access before the first user test.

## 11. Not decided here

- **Hosting.** Any container host plus managed PostgreSQL 16 fits this design.
  It is needed before the moderated tests (S1, S2) and the S5 timing test, and
  belongs with the first deploy task.
- **Abuse limits beyond the spec.** A per-IP limit on code requests would stop
  one client from emailing many addresses. It changes visible behaviour, so it
  is raised as a question on AXFF-163 rather than added here.
