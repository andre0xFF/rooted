# 0002: Walking skeleton (account, garden with beds, plantings list)

Status: draft

Brief: [briefs/0002-walking-skeleton.md](../briefs/0002-walking-skeleton.md) ·
Flows and screens: [design/0002-walking-skeleton.md](../design/0002-walking-skeleton.md) ·
Technical spec: [design/0002-walking-skeleton-tech.md](../design/0002-walking-skeleton-tech.md)

## Problem

A grower needs to record what is planted in each bed of each garden and read it
back on web/desktop and on mobile. This slice is the smallest version of that.
It goes through every layer of the system. Personas, success measures and
non-goals are in the brief.

## Domain terms

- **Account**: one person, identified by their email address. There are no
  passwords: the person signs in with a one-time code that Rooted sends to that
  email. The first successful sign-in with a new email creates the account.
- **Garden owner**: the account that created the garden. In this slice only
  the owner can see or change a garden, its beds and its plantings. A later
  slice lets the owner share a garden with other accounts.
- **Visibility**: who can see a garden without a role on it (private or public). In this slice
  every garden is private, and there is no setting to change it.
- **Sign-in code**: 6 digits, sent by email. It works once, for 10 minutes, and
  only while it is the newest code for that email.
- **Garden**: a named place that the account manages. A home gardener usually
  has one. A business has one per client site.
- **Bed**: a named growing space in one garden that is cared for as one: a
  raised bed, a row, a greenhouse bench or a group of pots. Users name each bed
  as they like ("Raised bed 2"). A bed is not split further in this slice.
- **Planting**: one crop in one bed: plant name, date planted, optional
  quantity.
- **Archive**: archiving takes a garden, bed or planting out of its list
  without deleting anything. Archived items show in an "Archived ({n})" section
  at the end of their list, which starts collapsed and is hidden when {n} is 0.
  There the owner can restore an item or delete it ("Delete…"). Nothing is
  deleted unless it is archived first, and only the owner can delete. This is
  the delete rule of the garden model (brief 0003, BED-022). In this slice the
  only role is owner.
- **Counts and names**: list counts ("3 beds", "4 plantings") count only items
  that are not archived. Name rules also count archived items, so an archived
  bed keeps its name.

## Field rules

These rules apply wherever the field shows. "Trimmed" means that leading and
trailing spaces are removed before the value is checked and saved.

| Field        | Rule                                                                       | Error text                                                                                       |
| ------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Email        | Required. Trimmed. One `@` with text before and after it. ≤ 254 characters | "Enter a valid email address."                                                                   |
| Sign-in code | Required. Exactly 6 digits. Spaces are ignored                             | "Enter the 6-digit code."                                                                        |
| Garden name  | Required. Trimmed. 1–60 characters. Unique per account, ignoring case      | "Enter a name." / "Use 60 characters or fewer." / "You already have a garden called {name}."     |
| Bed name     | Required. Trimmed. 1–60 characters. Unique per garden, ignoring case       | "Enter a name." / "Use 60 characters or fewer." / "This garden already has a bed called {name}." |
| Plant name   | Required. Trimmed. 1–80 characters. Need not be unique                     | "Enter a plant name." / "Use 80 characters or fewer."                                            |
| Date planted | Required. A real calendar date. Defaults to today on the device            | "Enter a date."                                                                                  |
| Quantity     | Optional. Whole number 1–9999                                              | "Enter a whole number from 1 to 9999."                                                           |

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
  garden is saved and its Garden screen opens (empty beds, WS-20).
- **WS-12** Garden name errors: when the name breaks a garden name rule, the
  field shows the error text and nothing is saved. The same name is allowed in
  two different accounts.
- **WS-13** Gardens list: the Gardens screen lists all gardens of the account,
  sorted by name. Each row shows the garden name and its number of beds
  ("1 bed", "3 beds"). Selecting a row opens that garden.
- **WS-14** Rename garden: when the user renames a garden with a valid name,
  the new name shows on the Garden screen and in the Gardens list. Rules from
  WS-12 apply. Keeping the current name with different case is allowed.
- **WS-15** Archive and delete garden: when the owner chooses Archive garden,
  the garden leaves the Gardens list, shows in its "Archived" section, and the
  Gardens screen opens. Its beds and plantings do not change. Restore puts it
  back in the list. "Delete…", which shows only in the "Archived"
  section, opens a confirmation with the garden name and the number of beds
  and plantings that will be deleted. Cancel changes nothing. Delete removes
  the garden, its beds and their plantings. A garden that is not archived
  cannot be deleted.

### Beds

- **WS-20** Empty beds: given a garden with no beds, the Garden screen shows
  "No beds yet", the text "A bed can be a raised bed, a row, a greenhouse bench or a group of pots.", and
  an "Add bed" button.
- **WS-21** Add bed: when the user submits a valid bed name, the bed is
  saved and shows in the garden's bed list.
- **WS-22** Bed name errors: when the name breaks a bed name rule, the field
  shows the error text and nothing is saved. The same bed name is allowed in
  two different gardens.
- **WS-23** Beds list: the Garden screen lists all beds of the garden, sorted
  by name. Each row shows the bed name and its number of plantings
  ("1 planting", "4 plantings"). Selecting a row opens that bed.
- **WS-24** Rename bed: same behaviour as WS-14, for a bed in its garden.
- **WS-25** Archive and delete bed: same behaviour as WS-15, for a bed in the
  Garden screen's list. Archiving a bed returns to the Garden screen. The bed is
  archived with its plantings. The confirmation shows the bed name and the
  number of plantings that will be deleted. A bed that is not archived cannot
  be deleted.

### Plantings

- **WS-30** Empty plantings: given a bed with no plantings, the Bed screen
  shows "Nothing planted yet", the text "Add what you planted here and when.",
  and an "Add planting" button.
- **WS-31** Add planting: when the user submits a plant name, a date planted
  and an optional quantity that meet the field rules, the planting is saved and
  shows in the bed's plantings list. The date field is set to today when the
  form opens.
- **WS-32** Planting field errors: when a field breaks its rule, that field
  shows its error text and nothing is saved.
- **WS-33** Plantings list: the Bed screen lists all plantings of the bed,
  newest date planted first, then by plant name. Each row shows the plant name,
  the date planted, and the quantity when set ("× 12").
- **WS-34** Edit planting: when the user changes any field of a planting with
  valid values and saves, the list shows the new values in the right order.
- **WS-35** Archive and delete planting: same behaviour as WS-15, for a
  planting in the Bed screen's list. The confirmation shows the plant name and
  date. A planting that is not archived cannot be deleted.

### Across screens

- **WS-40** Cross-device: given a garden, bed or planting saved on the web
  bundle, when the same account signs in or refreshes on the Lynx bundle, then
  it shows there. The reverse direction also passes.
- **WS-41** Persistence: everything saved is still there after sign out and
  sign in.
- **WS-42** Loading: while a screen's data has not arrived after 300 ms, the
  screen shows a loading indicator in place of the list. It never shows an
  empty state while it is still loading.
- **WS-43** Load error: when a screen's data cannot load (no network, server
  error, or no answer within 15 seconds), the screen shows "Couldn't load
  {gardens | beds | plantings}." with the text "Check your connection and try
  again." and a "Try again" button. Try again loads the data again.
- **WS-44** Save error: when a create, rename, edit or delete cannot be saved,
  the form or confirmation stays open with all entered values, shows "Couldn't
  save. Check your connection and try again.", and nothing changes in the list.
- **WS-45** No duplicates: while a save is in progress the submit button is
  disabled and shows "Saving…". Pressing it twice, or retrying after WS-44,
  results in at most one saved item.
- **WS-46** Where am I: the Bed screen shows the garden name and the bed
  name. Back goes from Bed to Garden and from Garden to Gardens.
- **WS-47** Layout: below 768 px window width, each screen fills the window and
  opens on top of the previous one. At 768 px and wider, the Garden screen shows
  the beds list and the selected bed's plantings side by side. The first bed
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
Technical choices (auth method, storage, sync, routing) and the test level
for each criterion are in the
[technical spec](../design/0002-walking-skeleton-tech.md).

## Test ids

Every id below must appear in a test name under `src/**/*.test.*` once this
spec is `shipped`.

- Account: WS-01, WS-02, WS-03, WS-04, WS-05, WS-06, WS-07, WS-08, WS-09
- Gardens: WS-10, WS-11, WS-12, WS-13, WS-14, WS-15
- Beds: WS-20, WS-21, WS-22, WS-23, WS-24, WS-25
- Plantings: WS-30, WS-31, WS-32, WS-33, WS-34, WS-35
- Across screens: WS-40, WS-41, WS-42, WS-43, WS-44, WS-45, WS-46, WS-47, WS-48
- Accessibility: WS-50, WS-51, WS-52, WS-53, WS-54, WS-55
