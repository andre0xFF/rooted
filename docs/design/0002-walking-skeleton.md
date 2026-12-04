# Design 0002: Walking skeleton flows and screens

Spec: [specs/0002-walking-skeleton.md](../specs/0002-walking-skeleton.md) ·
Brief: [briefs/0002-walking-skeleton.md](../briefs/0002-walking-skeleton.md)

This document shows how the spec behaves on screen. The spec's acceptance
criteria (`WS-xx`) are the source of truth. When this document and the spec
disagree, the spec wins and this document must be fixed.

## Screen inventory

| Id  | Screen / surface              | Purpose                                                   | Criteria                   |
| --- | ----------------------------- | --------------------------------------------------------- | -------------------------- |
| S1  | Sign in                       | Enter an email to get a code                              | WS-01, WS-03, WS-09        |
| S2  | Enter code                    | Enter the emailed code; new code; other email             | WS-02, WS-04, WS-05, WS-06 |
| S3  | Gardens                       | List the account's gardens, account menu                  | WS-08, WS-10, WS-13        |
| S4  | Garden                        | List the beds of one garden                               | WS-48, WS-20, WS-23, WS-47 |
| S5  | Bed                           | List the plantings of one bed                             | WS-30, WS-33, WS-46        |
| F1  | Garden form (create / rename) | One field: name                                           | WS-11, WS-12, WS-14        |
| F2  | Bed form (add / rename)       | One field: name                                           | WS-21, WS-22, WS-24        |
| F3  | Planting form (add / edit)    | Plant name, date planted, quantity                        | WS-31, WS-32, WS-34        |
| A1  | Archived section              | Restore or delete archived items at the end of S3, S4, S5 | WS-15, WS-25, WS-35        |
| C1  | Delete confirmation           | Confirm deleting an archived garden, bed or planting      | WS-15, WS-25, WS-35        |

Every list screen (S3, S4, S5) has four states: **loading** (WS-42), **error**
(WS-43), **empty** (WS-10, WS-20, WS-30) and **filled**. Every form and
confirmation has three: **editing**, **saving** (WS-45) and **save error**
(WS-44).

## Flows

### First run: first sign-in to first planting (success measure S1)

```mermaid
flowchart TD
  A[Open app] --> B{Signed in?}
  B -- yes --> G[S3 Gardens]
  B -- no --> S1[S1 Sign in]
  S1 -- "valid email: code emailed" --> S2[S2 Enter code]
  S1 -- "email error" --> S1
  S2 -- "code accepted, new email" --> G0[S3 Gardens: empty]
  S2 -- "code accepted, known email" --> G
  S2 -- "code not accepted / send a new code" --> S2
  S2 -- "use a different email" --> S1
  G0 -- "Create garden" --> F1[F1 Garden form]
  F1 -- saved --> P0[S4 Garden: no beds]
  P0 -- "Add bed" --> F2[F2 Bed form]
  F2 -- saved --> P1[S4 Garden: bed list]
  P1 -- "select bed" --> L0[S5 Bed: nothing planted]
  L0 -- "Add planting" --> F3[F3 Planting form]
  F3 -- saved --> L1[S5 Bed: plantings list]
```

There is no separate sign-up. A new email and a known email go through the same
two screens; the first accepted code creates the account. The shortest path is
7 screens and 5 submits plus one trip to the email inbox: email, code, create
garden, add bed, open bed, add planting.

### Returning user: find what is in a bed (success measure S2)

```mermaid
flowchart LR
  A[Open app] --> G[S3 Gardens] -- "select garden" --> P[S4 Garden] -- "select bed" --> L[S5 Bed]
```

On wide windows (≥ 768 px), S4 and S5 share one screen. Selecting a bed
changes the right pane and does not navigate (WS-47).

### Edit, archive and delete (any garden, bed or planting)

Delete rule: archive first, then delete only from the archive. Only the owner
deletes (brief 0003, BED-022).

```mermaid
flowchart TD
  X[S3 / S4 / S5] -- "Options (⋯)" --> M{Menu}
  M -- "Rename / Edit" --> F[F1 / F2 / F3 prefilled]
  F -- saved --> X
  F -- Cancel --> X
  M -- Archive --> AR[Item moves to the Archived section; garden archive returns to S3, bed archive returns to S4]
  AR --> A1[A1 Archived section at the end of the list]
  A1 -- Restore --> X
  A1 -- "Delete… (owner)" --> C[C1 Delete confirmation]
  C -- Cancel --> A1
  C -- Delete --> Y[Item and its contents removed]
```

### Saving and errors (all forms and confirmations)

```mermaid
stateDiagram-v2
  [*] --> Editing
  Editing --> Editing: submit with field errors (WS-54 focus first invalid field)
  Editing --> Saving: submit valid
  Saving --> Closed: saved
  Saving --> SaveError: network or server error
  SaveError --> Saving: submit again (WS-45, no duplicate)
  SaveError --> Closed: Cancel
  Closed --> [*]
```

### Loading a list screen

```mermaid
stateDiagram-v2
  [*] --> Waiting
  Waiting --> Loading: no data after 300 ms
  Waiting --> Filled: data, 1+ items
  Waiting --> Empty: data, 0 items
  Loading --> Filled
  Loading --> Empty
  Waiting --> Error: failure or 15 s timeout
  Loading --> Error
  Error --> Waiting: Try again
```

Under 300 ms the screen stays blank below the header. This stops a loading
indicator from flashing on fast connections.

## Screens: mobile (below 768 px)

Wireframes are low fidelity. They fix content, order and actions, not visual
style. `[ Button ]` is a button, `( text )` is a field, `⋯` opens the options
menu, `‹` is back.

### S1 Sign in and S2 Enter code

```text
┌──────────────────────────────┐   ┌──────────────────────────────┐
│           Rooted             │   │ ‹ Use a different email      │
│                              │   │ Check your email             │
│ Sign in or create an account │   │                              │
│                              │   │ We sent a 6-digit code to    │
│ Email                        │   │ ana@example.com.             │
│ ( ana@example.com          ) │   │                              │
│                              │   │ Code                         │
│ We'll email you a 6-digit    │   │ ( 4 8 1 _ _ _              ) │
│ code. No password needed.    │   │ ⚠ That code is wrong or has  │
│                              │   │   expired.                   │
│ [       Email me a code    ] │   │ [         Sign in          ] │
│                              │   │                              │
│                              │   │ Send a new code in 30 s      │
└──────────────────────────────┘   └──────────────────────────────┘
          S1, editing                      S2, after WS-04
```

- S1 is the only entry point, for new and returning users. The heading says
  both ("Sign in or create an account"), so nobody looks for a sign-up link.
- The code is **one** text field with a numeric keyboard, not six separate
  boxes. One field works with paste, with the platform's one-time-code
  autofill (iOS suggests the code from Mail; Android from the notification),
  and with screen readers.
- When the sixth digit is entered, the code is submitted without pressing
  "Sign in". The button stays for users who prefer it and for keyboard users.
- The user may switch to their email app and back. S2 stays open with the
  email shown, and the countdown keeps running.
- While a code is being checked, the button shows "Signing in…" and is
  disabled (same pattern as WS-45).
- "Didn't get it? Check your spam folder." shows under the countdown once it
  reaches 0.

### S3 Gardens

```text
┌──────────────────────────────┐   ┌──────────────────────────────┐
│ Gardens               [ ☰ ]  │   │ Gardens               [ ☰ ]  │
│──────────────────────────────│   │──────────────────────────────│
│                              │   │ Back garden                › │
│        No gardens yet        │   │ 4 beds                       │
│                              │   │──────────────────────────────│
│  Add your first garden to    │   │ Silva residence            › │
│  start recording what you    │   │ 2 beds                       │
│  plant.                      │   │──────────────────────────────│
│                              │   │ Sousa house                › │
│     [ Create garden ]        │   │ 0 beds                       │
│                              │   │──────────────────────────────│
│                              │   │                              │
│                              │   │ [ + Create garden ]          │
└──────────────────────────────┘   └──────────────────────────────┘
          empty (WS-10)                    filled (WS-13)
```

- `☰` is the account menu, with the label "Account menu". It shows the signed-in
  email and "Sign out" (WS-08).
- In the filled state, "Create garden" stays at the end of the list. It is not a
  floating button, so it never covers the last row.
- Garden options (rename, archive) are on S4, not on the rows. This keeps rows
  as single, large tap targets.

### S4 Garden

```text
┌──────────────────────────────┐   ┌──────────────────────────────┐
│ ‹ Gardens                    │   │ ‹ Gardens                    │
│ Silva residence        [ ⋯ ] │   │ Silva residence        [ ⋯ ] │
│──────────────────────────────│   │──────────────────────────────│
│                              │   │ Front bed                  › │
│         No beds yet          │   │ 3 plantings                  │
│                              │   │──────────────────────────────│
│  A bed can be a raised bed,  │   │ Greenhouse                 › │
│  a row, a greenhouse bench   │   │ 0 plantings                  │
│  or a group of pots.         │   │──────────────────────────────│
│        [ Add bed ]           │   │                              │
│                              │   │ [ + Add bed ]                │
└──────────────────────────────┘   └──────────────────────────────┘
          empty (WS-20)                    filled (WS-23)
```

- `⋯` "Garden options": "Rename garden", "Archive garden".
- Garden not found (WS-48): the body shows "Garden not found." and a "Go to
  Gardens" link. No options button.

### S5 Bed

```text
┌──────────────────────────────┐   ┌──────────────────────────────┐
│ ‹ Silva residence            │   │ ‹ Silva residence            │
│ Front bed              [ ⋯ ] │   │ Front bed              [ ⋯ ] │
│──────────────────────────────│   │──────────────────────────────│
│                              │   │ Tomato 'San Marzano'   [ ⋯ ] │
│     Nothing planted yet      │   │ 12 Apr 2026 · × 6            │
│                              │   │──────────────────────────────│
│  Add what you planted here   │   │ Basil                  [ ⋯ ] │
│  and when.                   │   │ 12 Apr 2026                  │
│                              │   │──────────────────────────────│
│      [ Add planting ]        │   │ Garlic                 [ ⋯ ] │
│                              │   │ 3 Nov 2025 · × 40            │
│                              │   │──────────────────────────────│
│                              │   │ [ + Add planting ]           │
└──────────────────────────────┘   └──────────────────────────────┘
          empty (WS-30)                    filled (WS-33)
```

- The back link is the garden name. This answers "which Front bed?" for a
  business with many gardens (WS-46).
- Header `⋯` "Bed options": "Rename bed", "Archive bed".
- Row `⋯` "Options for {plant name}": "Edit", "Archive". Selecting the row
  itself also opens Edit.

### Forms F1, F2, F3

On mobile, forms open full screen. The primary action is at the bottom of the
content and moves up with the keyboard.

```text
┌──────────────────────────────┐   ┌──────────────────────────────┐
│ Cancel        New garden     │   │ Cancel        Add planting   │
│──────────────────────────────│   │──────────────────────────────│
│ Name                         │   │ Plant name                   │
│ ( Silva residence          ) │   │ (                          ) │
│                              │   │ ⚠ Enter a plant name.        │
│ ⚠ You already have a garden  │   │ Date planted                 │
│   called Silva residence.    │   │ ( 04/12/2026            📅 ) │
│                              │   │ Quantity (optional)          │
│ [      Create garden       ] │   │ (                          ) │
│                              │   │                              │
│                              │   │ [      Add planting        ] │
└──────────────────────────────┘   └──────────────────────────────┘
      F1, field error (WS-12)            F3, field error (WS-32)
```

| Form | Create title / button           | Edit title / button      |
| ---- | ------------------------------- | ------------------------ |
| F1   | "New garden" / "Create garden"  | "Rename garden" / "Save" |
| F2   | "New bed" / "Add bed"           | "Rename bed" / "Save"    |
| F3   | "Add planting" / "Add planting" | "Edit planting" / "Save" |

- Saving (WS-45): the button shows "Saving…" and is disabled. Fields are read
  only.
- Save error (WS-44): a banner at the top of the form shows "Couldn't save.
  Check your connection and try again.". Values are kept and the button is
  enabled again.
- Date planted uses the platform date picker. Typing a date is also allowed on
  web. Quantity opens a numeric keyboard.

### A1 Archived section

At the end of each list (S3, S4, S5), after the add button. It shows only when
at least one item is archived.

```text
│──────────────────────────────│
│ Archived (2)               ⌄ │
│──────────────────────────────│
│ Old greenhouse               │
│ [ Restore ] [ Delete… ]      │
│──────────────────────────────│
```

- The section starts collapsed. Its header is a button with the label
  "Archived, 2 items, collapsed" or "expanded".
- Archived rows show only the name (plant name and date for a planting). They
  do not open the item.
- "Delete…" opens C1. Only the owner sees it.
- Archive has no confirmation: it deletes nothing and Restore undoes it.

### C1 Delete confirmation

```text
┌──────────────────────────────┐
│ Delete "Silva residence"?    │
│                              │
│ This also deletes 2 beds     │
│ and 5 plantings. You can't   │
│ undo this.                   │
│                              │
│ [ Cancel ]   [ Delete ]      │
└──────────────────────────────┘
```

| Item     | Title                    | Body                                                               |
| -------- | ------------------------ | ------------------------------------------------------------------ |
| Garden   | Delete "{garden}"?       | This also deletes {n} beds and {m} plantings. You can't undo this. |
| Bed      | Delete "{bed}"?          | This also deletes {m} plantings. You can't undo this.              |
| Planting | Delete {plant} ({date})? | You can't undo this.                                               |

- When a count is 0, leave out that part ("This also deletes 2 beds." or only
  "You can't undo this.").
- "Delete" is the destructive button. It shows as destructive with text, not
  only color. Initial focus goes on "Cancel".

### Loading and error states (S3, S4, S5)

```text
┌──────────────────────────────┐   ┌──────────────────────────────┐
│ ‹ Gardens                    │   │ ‹ Gardens                    │
│ Silva residence        [ ⋯ ] │   │ Silva residence        [ ⋯ ] │
│──────────────────────────────│   │──────────────────────────────│
│                              │   │                              │
│            ◌                 │   │  ⚠ Couldn't load beds.       │
│       Loading beds…          │   │  Check your connection and   │
│                              │   │  try again.                  │
│                              │   │                              │
│                              │   │       [ Try again ]          │
└──────────────────────────────┘   └──────────────────────────────┘
       loading (WS-42)                     error (WS-43)
```

- The header shows the name that is already known (from the screen before).
  When the screen opens from a web address, the header shows the loading text
  until the name arrives.
- The loading text is announced to screen readers once. The error is announced
  when it appears.

## Screens: web/desktop (768 px and wider)

S1, S2 and S3 use the same layout in a centered column, max 480 px wide for S1
and S2 and 720 px wide for S3. S4 and S5 merge into one two-pane screen
(WS-47). Forms and C1 open as modal dialogs, max 480 px wide.

```text
┌────────────────────────────────────────────────────────────────────────┐
│ Rooted   ‹ Gardens / Silva residence                     ana@… [ ☰ ]  │
├───────────────────────────┬────────────────────────────────────────────┤
│ Silva residence     [ ⋯ ] │ Front bed                            [ ⋯ ] │
│───────────────────────────│────────────────────────────────────────────│
│▌Front bed                 │ Tomato 'San Marzano'   12 Apr 2026  × 6  ⋯ │
│ 3 plantings               │ Basil                  12 Apr 2026       ⋯ │
│───────────────────────────│ Garlic                  3 Nov 2025  × 40 ⋯ │
│ Greenhouse                │                                            │
│ 0 plantings               │ [ + Add planting ]                         │
│───────────────────────────│                                            │
│ [ + Add bed ]             │                                            │
└───────────────────────────┴────────────────────────────────────────────┘
        beds pane (1/3)                 plantings pane (2/3)
```

- The selected bed has a bar marker and bold text, and is exposed as
  "selected" to screen readers. It is not shown by color only.
- The first bed is selected when the screen opens. With no beds, the left
  pane shows the S4 empty state and the right pane is empty.
- Each pane has its own loading and error state. A plantings load error does
  not hide the beds list.
- When the window gets narrower than 768 px, the layout changes to the mobile
  stack and keeps the selected bed open as S5.

## Accessibility notes

These notes support WS-50 to WS-55.

- **Order**: screen reader and keyboard order is header, then list, then the
  add button. In two-pane, the beds pane comes before the plantings pane.
- **Headings**: each screen title is a level-1 heading. Pane titles in two-pane
  are level-2.
- **Rows**: a list row reads as "{name}, {count}" or "{plant}, planted {date},
  quantity {n}". Row options buttons read "Options for {name}".
- **Errors**: field errors sit below the field, start with a warning icon that
  has a hidden "Error:" label, and are linked to the field so they are read
  with it.
- **Dialogs**: focus moves into the dialog on open and stays inside while it is
  open. Escape and Cancel close it. Focus returns to the control that opened
  it.
- **Outdoor use**: Ana and Rui's crew use the phone in sun and with gloves.
  This is why targets are 44 pt (WS-51), contrast is 4.5:1 minimum (WS-52),
  and there are no swipe-only actions. Every action has a visible button.
- **Motion**: no animation is needed to understand a change. Respect the
  system "reduce motion" setting.

## Design tokens

The repo has no shared design tokens or components yet. This design uses
semantic roles only: `surface`, `text`, `text-muted`, `primary`, `danger`,
`focus`, `divider`, and the spacing steps `xs`, `s`, `m`, `l`. The build stage
defines their values once, in one place, so later slices can reuse them. The
values must meet WS-52.

## Assumptions

- Gardens is always the home screen, also for a user with one garden. One
  rule for everyone is simpler, and the cost is one tap for home gardeners.
- After "Create garden" the new garden opens. This shortens the first-run path
  (S1).
- A garden or bed can be renamed. Typos are common, and delete-and-recreate
  would lose the plantings.
- A date planted in the future is allowed. Some growers record planned
  plantings.
