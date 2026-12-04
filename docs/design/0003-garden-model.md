# Design 0003: Garden model — flows, screens and states

Status: draft (Design stage, UX part)

Context: [spec 0003](../specs/0003-garden-model.md) (why, terms, roles and
acceptance criteria). The spec wins on conflict. Criterion ids in brackets link each
flow step to its acceptance criterion.

## Navigation

Four tabs on mobile (bottom bar) and web/desktop (left rail):

| Tab     | Content                                                         |
| ------- | --------------------------------------------------------------- |
| Today   | Tasks due today and overdue, rolled up by bed or group.         |
| Garden  | Garden screen: bed cards under area headings; groups.           |
| Learn   | Plant library, pests, seasonal "plant now" list for the garden. |
| Account | Reminders, garden location, Gardens list, sharing (R2).         |

R2 adds a garden switcher above the tab content when the account has a role on
2 or more gardens
[SITE-002, SITE-003].

## Flow 1: First run to first reminder (P1)

```mermaid
flowchart TD
  A[Sign in, new account] --> CG[Gardens, empty: Create garden WS-10]
  CG --> B[New garden opens, empty: Add your first bed]
  B --> C[Bed form: name required, type/size/sun optional]
  C --> D{Location set?}
  D -- no --> E[Ask location once: search / use my location / skip]
  D -- yes --> F
  E --> F[Bed screen, empty: Add plantings]
  F --> G[Plant search, multi-select]
  G --> H[Review: count, variety, stage, date per plant]
  H --> I[Suggested bed watering plan: accept / edit / dismiss]
  I --> J[Bed screen with plantings and plan]
  J --> K[Today list shows first task when due]
```

Criteria: WS-10, BED-001, BED-002, BED-003, PLT-001, PLT-002, PLT-004,
CARE-002. Target: SM1 (≤ 5 min for creating the garden, 2 beds and 6
plantings). On later opens, an account with 1 garden opens straight into its
Today list (spec assumption A4, which replaces the walking-skeleton assumption
"Gardens is always the home screen").

## Flow 2: Daily care from the Today list (P1)

```mermaid
flowchart TD
  N[Daily digest notification 08:00] --> T[Today list]
  T --> R1[Row: Water · Bed 2 · 6 plantings]
  R1 -- tap check --> D1[Done + Undo 5 s]
  R1 -- open --> TS[Task screen: plantings, all checked]
  TS -- uncheck 1, confirm --> D2[Done for 5; plant-only task tomorrow for 1]
  R1 -- swipe/menu --> SK[Skip / Snooze 1 day / Snooze to date]
  D1 --> H[Bed history entry]
  D2 --> H
```

Criteria: NOTIF-001, NOTIF-004, TODAY-002, TODAY-010, TODAY-011, TODAY-012,
CARE-010, CARE-011, CARE-012. Target: SM3 (1 tap).

## Flow 3: Care for a group across beds (P1, P2)

```mermaid
flowchart TD
  K[Learn: Tomato page] --> G1[Group all my tomatoes]
  G1 --> G2[Group screen: 5 plantings in 3 beds]
  G2 --> CP[Add care plan: Feed every 14 days]
  CP --> T[Today: Feed · All tomatoes · 5 plantings]
```

Criteria: GRP-001, GRP-003, GRP-004, CARE-001.

## Flow 4: What to plant next (P1)

```mermaid
flowchart TD
  B[Bed screen] --> P[What can I plant here now?]
  P --> L[List: plants in window today, other families first]
  L --> K[Plant page with dates for this garden]
  K --> A[Add as planting: stage planned or sown]
```

Criteria: KNOW-002, KNOW-004, PLT-010. Target: SM6.

## Flow 5: Business day (R2, P2/P3)

```mermaid
flowchart TD
  O[Owner: garden switcher / All gardens] --> AS[Assign plan or task to editor]
  AS --> M[Editor Today: My tasks, grouped by garden]
  M --> V[Garden Visit view]
  V --> C[Complete tasks, notes, photos]
  C --> F[Finish visit]
  F --> S[Summary: share link or PDF to client]
```

Criteria: SITE-002, TEAM-002, TEAM-003, TEAM-004, SITE-010, SITE-011, SITE-012.
Target: SM5.

## Flow 6: Archive, then delete

```mermaid
flowchart TD
  B[Bed screen · menu] --> A{Active plantings?}
  A -- yes --> F[Dialog lists them: finish or move each]
  F --> A
  A -- no --> AR[Archive: bed leaves Garden and Today]
  AR --> L[Archived n section at the end of the bed list: full history]
  L --> R[Restore: owner or editor]
  L --> D{Role is owner?}
  D -- no --> N[No Delete action shown]
  D -- yes --> C[Confirm: bed name, n plantings, n harvest records]
  C --> X[Deleted permanently]
```

Criteria: BED-020, BED-021, BED-022, BED-023. The same flow applies to areas
(BED-023: move or archive active beds first), plantings and gardens. Groups
and care plans have no archive: the owner or an editor deletes them (GRP-005).
A planting at the normal end of its season is marked finished, not archived
(PLT-012).

## Screens (text wireframes)

### Today (mobile)

```text
┌──────────────────────────────────────┐
│ Today      Tomorrow     This week    │
├──────────────────────────────────────┤
│ OVERDUE                              │
│ ○ Feed · All tomatoes · 5 plantings  │
│   2 days overdue                     │
│ WATER                                │
│ ○ Bed 1 · 4 plantings                │
│ ○ Bed 2 · 6 plantings                │
│ ○ Patio pots · 8 plantings           │
│ HARVEST                              │
│ ○ Courgette (Bed 3) · Plant-only     │
│                    ● Not synced yet  │
├──────────────────────────────────────┤
│  Today   Garden   Learn   Account    │
└──────────────────────────────────────┘
```

### Garden screen

```text
┌──────────────────────────────────────┐
│ Back garden                 + Bed    │
│ RAISED BEDS (area)                   │
│ ┌───────────────┐ ┌───────────────┐  │
│ │ Bed 1         │ │ Bed 2         │  │
│ │ Raised · 4 pl │ │ Raised · 6 pl │  │
│ │ 1 due today   │ │ 2 due today   │  │
│ └───────────────┘ └───────────────┘  │
│ OTHER BEDS                           │
│ ┌───────────────┐                    │
│ │ Patio pots    │  GROUPS            │
│ │ 8 containers  │  All tomatoes (5)  │
│ └───────────────┘                    │
│ Archived (2)                       ⌄ │
└──────────────────────────────────────┘
```

### Bed screen

```text
┌──────────────────────────────────────┐
│ ← Bed 2   Raised · 1.2×2.4 m · Sun   │
│ Plantings   Care   History           │
│ ⚠ Mixed water needs: Basil, Rosemary │
│ Tomato 'Sungold' ×3  growing         │
│ Basil ×6             growing         │
│ Rosemary ×1          growing         │
│ + Add plantings                      │
│ What can I plant here now? →         │
└──────────────────────────────────────┘
```

On web/desktop, Today and the bed screen show side by side (list on the left,
selected bed or task on the right) when the window is ≥ 960 px wide.

## States

| Screen       | Empty                                                      | Loading               | Error                                                                     | Success                          |
| ------------ | ---------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------- | -------------------------------- |
| Garden       | "Add your first bed" with one button [BED-001]             | Skeleton cards, max 3 | "Could not load your garden. Try again" + retry; cached data if any       | Bed cards                        |
| Today        | "Nothing due today. Next: Water Bed 1, Thu" [TODAY-006]    | Skeleton rows         | Offline: cached list + "Offline" bar [OFF-001]                            | Rows; "Done" + Undo [TODAY-010]  |
| Bed          | "No plantings yet" + Add plantings + What can I plant now? | Skeleton list         | Save fails: inline message, input kept                                    | Planting list                    |
| Plant search | "No match. Add '<text>' as a custom plant" [PLT-003]       | Spinner after 300 ms  | Offline: "Needs a connection" [OFF-004]                                   | Results, multi-select            |
| Plant page   | —                                                          | Skeleton sections     | Location missing: banner "Add your location for planting dates" [BED-003] | Dates for this garden [KNOW-002] |
| History      | "Nothing recorded yet"                                     | Skeleton rows         | Older than 12 months offline: "Connect to see older history"              | Filter by year [HIST-002]        |

## Accessibility notes

- Every action on a row (complete, skip, snooze) is reachable without a swipe,
  through a visible menu button with a text label [TODAY-012].
- Touch targets ≥ 44 × 44 pt; the complete control on a Today row is ≥ 48 × 48 pt
  for use with gloves.
- Status is never shown by colour only: overdue rows have the text "n days
  overdue"; "Not synced yet" and "Plant-only" are text labels.
- Text contrast ≥ 4.5:1 (WCAG 2.2 AA), also in bright sunlight mode (no light
  grey body text).
- Screen readers read a rolled-up row as one sentence, for example "Water, Bed
  2, 6 plantings, due today. Double-tap to mark done."
- Undo stays for 5 s and is also announced to screen readers; the same action is
  available from the bed history afterwards.
- Layouts work at 200 % text size without loss of content.

## Design tokens and patterns

The app has no design system yet (only the [app shell](../specs/0001-app-shell.md)).
These patterns are proposed for reuse across features; the Architect and
Software Engineer decide where tokens live:

- **Rolled-up task row**: action · target · coverage count, check control,
  overflow menu.
- **Place card**: name, type, count line, due line.
- **Inline notice**: icon + one-line text + optional link (for "Mixed water
  needs", "Not synced yet", location banner).
- **Empty state**: one sentence + one primary action.
