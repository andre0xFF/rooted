# 0002: Walking skeleton (account, garden with plots, plantings list)

Status: draft

Flows and screens: [design/0002-walking-skeleton.md](../design/0002-walking-skeleton.md) ·
Technical spec: [design/0002-walking-skeleton-tech.md](../design/0002-walking-skeleton-tech.md)

## Why

### Problem

Growers track what is planted where in notebooks, spreadsheets and memory.
When a season gets busy, they lose track of which plot holds what and when it
went in. A gardening business has the same problem across many client sites.

Rooted has no product yet. This first slice is a **walking skeleton**: the
smallest set of user-visible behaviour that goes through every layer of the
system (sign-in, stored data, web and mobile clients). It answers one user
question: _"What is planted in each of my plots?"_ It also proves that the
architecture works end to end before we add more features.

### Personas

**Home gardener: Ana, 42.** She has a back garden with 4 raised beds and a
greenhouse. She plans on a laptop in the evening and checks her phone while
she is in the garden, sometimes with dirty gloves and in bright sun. Her goal
is to remember what she planted, where and when. Her constraints are little
free time, one-handed phone use outdoors, and no patience for set-up.

**Gardening business: Rui, 35, owner of a 3-person garden-care company.** He
maintains 20–40 client gardens. He keeps a record per site on a desktop in the
office. His crew records work on phones on site. His goal is to know, for each
client garden, what is planted in each bed. His constraints are many gardens
with similar plot names ("Front bed"), names that must be clear at a glance,
and a phone signal on site that is usually, but not always, good.

Both personas use the same flows in this slice. A business models each client
site as one garden. Garden sharing (decision 7) and business-only features
(clients, jobs) come later.

### Success measures

The slice is successful when all of these are true:

| #   | Measure                                                                                                                  | Target                                   | How we measure                                             |
| --- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- | ---------------------------------------------------------- |
| S1  | New users go from the sign-in screen to their first saved planting without help, including the trip to their email inbox | ≥ 8 of 10 test users, median ≤ 3 minutes | Moderated test: 5 home gardeners, 5 business users         |
| S2  | A business user finds the plantings of a named plot in a named garden, with 20 gardens in the account                    | ≥ 9 of 10 attempts in ≤ 20 seconds       | Same moderated test, seeded account                        |
| S3  | Data saved on one client (web or mobile) shows on the other client after sign-in or refresh                              | 100% of the spec sync tests pass         | Automated tests WS-40, WS-41                               |
| S4  | Every acceptance criterion in the spec has a passing test                                                                | 100%                                     | `just ci` (docs-check)                                     |
| S5  | The sign-in code email arrives after the user asks for it                                                                | ≥ 95 of 100 requests within 60 seconds   | Timed test sign-ins to Gmail, Outlook and iCloud addresses |

### Non-goals

- Tasks, inventory, harvests, clients or jobs.
- Sharing a garden with other users (decision 7) and garden visibility
  settings (decision 8).
- All knowledge content: plant database, pests, seasonal guidance. A plant is
  free text in this slice.
- Plot sizes, maps, layouts or photos.
- Offline editing. The app shows a clear error when it cannot reach the server.
- Passwords, and so password reset. Sign-in is by emailed code (see
  decisions).
- Social sign-in (Google, Apple) and phone-number (SMS) sign-in.
- Account deletion. It is a follow-up slice that must ship before any App
  Store release (see decisions).
- Search, sort options, filters, import or export.
- Native app store release. The mobile target is the Lynx bundle in a host app.

### Product decisions

Decided in review of the original brief (AXFF-162):

1. **Account deletion is a follow-up slice.** A user must be able to delete
   their own account, and all its gardens, plots and plantings, from inside the
   app. Apple requires this for any app that lets users sign up. It is not
   needed to prove the architecture, so it ships as its own small slice before
   any App Store release.
2. **No account types.** Home gardeners and businesses use the same kind of
   account. Working together happens by sharing gardens (decision 7), not
   through company or team accounts.
3. **Online only.** We expect crews to have signal most of the time, so
   offline editing stays out. If tests or support show crews often lose
   signal, we raise it as a new slice.
4. **The UI says "plot".** A plot is any named growing area: a bed, a row, a
   greenhouse or a group of pots. "Bed" is too narrow for greenhouses and pots.
   The empty state names examples ("Add a bed, row or greenhouse to this
   garden.") so users know what a plot is. Users name each plot as they like,
   for example "Raised bed 2".
5. **Sign in with an emailed code, no passwords.** The user enters their email
   and types the 6-digit code that Rooted emails them. The first sign-in with a
   new email creates the account, so there is one flow instead of sign-up and
   sign-in. This removes password rules, password reset and "email in use"
   errors. It also proves the email address is real. The cost is a trip to the
   inbox at each sign-in, so a session lasts 30 days from last use, and S5
   sets a delivery target for the email.
6. **One account per person.** An account belongs to whoever controls its
   email inbox. Rooted does not support or design for sharing one account.
   Each crew member has their own account. In this slice Rui uses Rooted on
   his own desktop and phone; his crew get access when he shares a garden
   with them (decision 7).
7. **People work together by sharing a garden.** A garden can be viewed and
   managed by more than one account. This covers a household that gardens
   together and a business crew that works on client sites, without company
   or team accounts. The account that creates a garden is its owner. In this
   slice only the owner can see or change a garden, and there is no sharing
   screen. Sharing (inviting by email, roles, removing access) is the next
   slice. This slice must not make sharing harder to add: data belongs to a
   garden, and access to a garden is given per account.
8. **Gardens have a visibility; in this slice every garden is private.**
   Visibility decides who can _see_ a garden without being given a role
   (decision 7). It never lets anyone _change_ a garden. Two levels:

   | Visibility        | Who can see it                                   |
   | ----------------- | ------------------------------------------------ |
   | Private (default) | Only the people with a role on the garden        |
   | Public            | Anyone; listed where Rooted shows public gardens |

   This slice has no visibility setting: every garden is private, as WS-48
   tests. "Public" waits for a feature that lists public gardens (for example
   a community or showcase area), because it needs a place to be found and a
   way to report bad content.

   There is no "anyone with the link" level. To show a garden to a client,
   the owner invites them as a **viewer** (decision 9). The garden then shows
   in the client's Gardens list, marked "View only", on laptop and phone, so
   nobody has to keep a link. The client needs an account, but with emailed
   codes (decision 5) that is one email and one code.

9. **Sharing roles: owner, editor, viewer.** They arrive with the sharing
   slice; this slice has only the owner.

   | Role   | Can                                                               |
   | ------ | ----------------------------------------------------------------- |
   | Owner  | Everything, including rename, delete, and managing who has a role |
   | Editor | View, and add, edit and delete plots and plantings                |
   | Viewer | View the garden, its plots and plantings; change nothing          |

   Everyone with a role on a garden, viewers included, sees who else has a
   role on it and which role. Accounts have no names yet, so each person shows
   as their email address. People who see a public garden without a role do
   not see this list.

### Open questions

None for this slice.

## Domain terms

- **Account**: one person, identified by their email address. There are no
  passwords: the person signs in with a one-time code that Rooted sends to that
  email. The first successful sign-in with a new email creates the account.
- **Garden owner**: the account that created the garden. In this slice only
  the owner can see or change a garden, its plots and its plantings. A later
  slice lets the owner share a garden with other accounts.
- **Visibility**: who can see a garden without a role on it (private or public). In this slice
  every garden is private, and there is no setting to change it.
- **Sign-in code**: 6 digits, sent by email. It works once, for 10 minutes, and
  only while it is the newest code for that email.
- **Garden**: a named place that the account manages. A home gardener usually
  has one. A business has one per client site.
- **Plot**: a named growing area in one garden. A garden bed is a plot, and so
  is a row, a greenhouse or a group of pots. "Plot" is the general term; users
  name each plot as they like ("Raised bed 2"). A plot is not split further in
  this slice.
- **Planting**: one crop in one plot: plant name, date planted, optional
  quantity.

## Field rules

These rules apply wherever the field shows. "Trimmed" means that leading and
trailing spaces are removed before the value is checked and saved.

| Field        | Rule                                                                       | Error text                                                                                        |
| ------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Email        | Required. Trimmed. One `@` with text before and after it. ≤ 254 characters | "Enter a valid email address."                                                                    |
| Sign-in code | Required. Exactly 6 digits. Spaces are ignored                             | "Enter the 6-digit code."                                                                         |
| Garden name  | Required. Trimmed. 1–60 characters. Unique per account, ignoring case      | "Enter a name." / "Use 60 characters or fewer." / "You already have a garden called {name}."      |
| Plot name    | Required. Trimmed. 1–60 characters. Unique per garden, ignoring case       | "Enter a name." / "Use 60 characters or fewer." / "This garden already has a plot called {name}." |
| Plant name   | Required. Trimmed. 1–80 characters. Need not be unique                     | "Enter a plant name." / "Use 80 characters or fewer."                                             |
| Date planted | Required. A real calendar date. Defaults to today on the device            | "Enter a date."                                                                                   |
| Quantity     | Optional. Whole number 1–9999                                              | "Enter a whole number from 1 to 9999."                                                            |

Sorting by name ignores case. Dates show in the device locale's short date format.

## Acceptance criteria

Each criterion id is also its test id. A criterion passes on both the web
bundle and the Lynx bundle unless it says otherwise.

### Account

- **WS-01** Request a code: given a signed-out user on the sign-in screen,
  when they enter a valid email and submit, then the code screen shows "We
  sent a 6-digit code to {email}." and one email is sent to that address. Its
  subject is "Your Rooted sign-in code". Its body shows the code, says it
  expires in 10 minutes, and says "If you didn't ask for this, you can ignore
  this email.". The screen and the email are the same whether or not an
  account exists for that email.
- **WS-02** Sign in with a code: when the user enters the code from the newest
  email within 10 minutes, then they are signed in. If no account existed for
  that email (ignoring case), one is created and the Gardens screen shows its
  empty state (WS-10). Otherwise the Gardens screen shows the account's
  gardens.
- **WS-03** Email error: when the email breaks the email rule, the field shows
  "Enter a valid email address." and no email is sent.
- **WS-04** Code not accepted: when the code is wrong, older than 10 minutes,
  already used, or not the newest code for that email, then the code screen
  shows "That code is wrong or has expired." and clears the code field. The
  message is the same in all four cases.
- **WS-05** Too many tries: after 5 codes are not accepted for the same newest
  code, that code stops working, even if correct, and the screen shows "Too
  many tries. Send a new code to continue.".
- **WS-06** New code or other email: the code screen has "Send a new code",
  which is disabled with a countdown ("Send a new code in 30 s") for 30 seconds
  after each email. Pressing it sends a new code and older codes stop working.
  After 5 code emails to one address within 1 hour, it shows "Too many codes
  sent. Try again in {n} minutes." and sends nothing. "Use a different email"
  goes back to the sign-in screen with the email filled in.
- **WS-07** Stay signed in: given a signed-in user, when they close and reopen
  the app (or reload the web page) within 30 days of their last use, then they
  are still signed in and see the Gardens screen.
- **WS-08** Sign out: when the user chooses Sign out from the account menu,
  then the sign-in screen shows. Going back (browser back or system back) does
  not show any garden data.
- **WS-09** Signed-out access: when a signed-out user opens any screen other
  than sign-in or the code screen (for example a garden web address), then the
  sign-in screen shows.

### Gardens

- **WS-10** Empty gardens: given an account with no gardens, the Gardens screen
  shows the heading "No gardens yet", the text "Add your first garden to start
  recording what you plant.", and a "Create garden" button.
- **WS-11** Create garden: when the user submits a valid garden name, then the
  garden is saved and its Garden screen opens (empty plots, WS-20).
- **WS-12** Garden name errors: when the name breaks a garden name rule, the
  field shows the error text and nothing is saved. The same name is allowed in
  two different accounts.
- **WS-13** Gardens list: the Gardens screen lists all gardens of the account,
  sorted by name. Each row shows the garden name and its number of plots
  ("1 plot", "3 plots"). Selecting a row opens that garden.
- **WS-14** Rename garden: when the user renames a garden with a valid name,
  the new name shows on the Garden screen and in the Gardens list. Rules from
  WS-12 apply. Keeping the current name with different case is allowed.
- **WS-15** Delete garden: when the user chooses Delete garden, a confirmation
  shows the garden name and the number of plots and plantings that will be
  deleted. Cancel changes nothing. Delete removes the garden, its plots and
  their plantings, and returns to the Gardens screen.

### Plots

- **WS-20** Empty plots: given a garden with no plots, the Garden screen shows
  "No plots yet", the text "Add a bed, row or greenhouse to this garden.", and
  an "Add plot" button.
- **WS-21** Add plot: when the user submits a valid plot name, the plot is
  saved and shows in the garden's plot list.
- **WS-22** Plot name errors: when the name breaks a plot name rule, the field
  shows the error text and nothing is saved. The same plot name is allowed in
  two different gardens.
- **WS-23** Plots list: the Garden screen lists all plots of the garden, sorted
  by name. Each row shows the plot name and its number of plantings
  ("1 planting", "4 plantings"). Selecting a row opens that plot.
- **WS-24** Rename plot: same behaviour as WS-14, for a plot in its garden.
- **WS-25** Delete plot: same behaviour as WS-15. The confirmation shows the
  plot name and the number of plantings that will be deleted. Delete returns to
  the Garden screen.

### Plantings

- **WS-30** Empty plantings: given a plot with no plantings, the Plot screen
  shows "Nothing planted yet", the text "Add what you planted here and when.",
  and an "Add planting" button.
- **WS-31** Add planting: when the user submits a plant name, a date planted
  and an optional quantity that meet the field rules, the planting is saved and
  shows in the plot's plantings list. The date field is set to today when the
  form opens.
- **WS-32** Planting field errors: when a field breaks its rule, that field
  shows its error text and nothing is saved.
- **WS-33** Plantings list: the Plot screen lists all plantings of the plot,
  newest date planted first, then by plant name. Each row shows the plant name,
  the date planted, and the quantity when set ("× 12").
- **WS-34** Edit planting: when the user changes any field of a planting with
  valid values and saves, the list shows the new values in the right order.
- **WS-35** Delete planting: when the user chooses Delete on a planting, a
  confirmation shows the plant name and date. Cancel changes nothing. Delete
  removes it from the list.

### Across screens

- **WS-40** Cross-device: given a garden, plot or planting saved on the web
  bundle, when the same account signs in or refreshes on the Lynx bundle, then
  it shows there. The reverse direction also passes.
- **WS-41** Persistence: everything saved is still there after sign out and
  sign in.
- **WS-42** Loading: while a screen's data has not arrived after 300 ms, the
  screen shows a loading indicator in place of the list. It never shows an
  empty state while it is still loading.
- **WS-43** Load error: when a screen's data cannot load (no network, server
  error, or no answer within 15 seconds), the screen shows "Couldn't load
  {gardens | plots | plantings}." with the text "Check your connection and try
  again." and a "Try again" button. Try again loads the data again.
- **WS-44** Save error: when a create, rename, edit or delete cannot be saved,
  the form or confirmation stays open with all entered values, shows "Couldn't
  save. Check your connection and try again.", and nothing changes in the list.
- **WS-45** No duplicates: while a save is in progress the submit button is
  disabled and shows "Saving…". Pressing it twice, or retrying after WS-44,
  results in at most one saved item.
- **WS-46** Where am I: the Plot screen shows the garden name and the plot
  name. Back goes from Plot to Garden and from Garden to Gardens.
- **WS-47** Layout: below 768 px window width, each screen fills the window and
  opens on top of the previous one. At 768 px and wider, the Garden screen shows
  the plots list and the selected plot's plantings side by side. The first plot
  in the list is selected when the screen opens.
- **WS-48** Private data: given garden G owned by account A, when account B opens
  G's web address, then B sees "Garden not found." with a link to Gardens. No
  data from G shows.

### Accessibility

- **WS-50** Names: every button, link, field and list row has an accessible
  name that a screen reader announces (VoiceOver, TalkBack, and a web screen
  reader). Icon-only buttons have a text label, for example "Garden options".
- **WS-51** Targets: on the Lynx bundle every interactive element has a touch
  target of at least 44 × 44 pt.
- **WS-52** Contrast: body text has a contrast ratio of at least 4.5:1 and
  large text and icons at least 3:1. Errors use text and an icon, not only
  color.
- **WS-53** Keyboard (web): every action can be done with the keyboard alone.
  Focus is always visible. Enter submits a form. Escape closes a dialog and
  returns focus to the control that opened it.
- **WS-54** Error focus: when a form submit fails validation, focus moves to
  the first invalid field and its error text is announced.
- **WS-55** Text size: with system or browser text size at 200%, all text and
  actions stay visible and usable without horizontal scrolling at 320 px width.

## Design notes

Flows, screens, states and copy are in
[design/0002-walking-skeleton.md](../design/0002-walking-skeleton.md).
Technical choices (auth method, storage, sync, routing) are in the
[technical spec](../design/0002-walking-skeleton-tech.md).

## Test ids

Each id with the test level or levels that prove it ([ADR 0012](../adr/0012-test-strategy.md)); the [technical spec](../design/0002-walking-skeleton-tech.md#9-test-levels-and-the-criteria-map) says what each test checks. Once this spec is `shipped`, every id below must appear in a test name. `manual` is a Lynx Explorer check on a device, done before the spec is set to `shipped`.

- WS-01: api, component
- WS-02: api, e2e
- WS-03: unit, component
- WS-04: api, component
- WS-05: api, component
- WS-06: api, component
- WS-07: api, e2e, manual
- WS-08: e2e, component
- WS-09: unit, e2e
- WS-10: component
- WS-11: api, component
- WS-12: unit, api, component
- WS-13: api, component
- WS-14: api, component
- WS-15: api, component
- WS-20: component
- WS-21: api, component
- WS-22: unit, api, component
- WS-23: api, component
- WS-24: api, component
- WS-25: api, component
- WS-30: component
- WS-31: unit, api, component
- WS-32: unit, component
- WS-33: unit, component
- WS-34: api, component
- WS-35: api, component
- WS-40: api, e2e, manual
- WS-41: e2e
- WS-42: unit, component
- WS-43: unit, component
- WS-44: component
- WS-45: api, component
- WS-46: component, e2e, manual
- WS-47: component, e2e, manual
- WS-48: api, e2e
- WS-50: component, manual
- WS-51: unit, component, manual
- WS-52: unit
- WS-53: e2e
- WS-54: component, e2e
- WS-55: e2e, manual
