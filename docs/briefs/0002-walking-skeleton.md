# Brief 0002: Walking skeleton (account, garden with beds, plantings list)

Spec: [specs/0002-walking-skeleton.md](../specs/0002-walking-skeleton.md) ·
Design: [design/0002-walking-skeleton.md](../design/0002-walking-skeleton.md)

## Problem

Growers track what is planted where in notebooks, spreadsheets and memory.
When a season gets busy, they lose track of which bed holds what and when it
went in. A gardening business has the same problem across many client sites.

Rooted has no product yet. This first slice is a **walking skeleton**: the
smallest set of user-visible behaviour that goes through every layer of the
system (sign-in, stored data, web and mobile clients). It answers one user
question: _"What is planted in each of my beds?"_ It also proves that the
architecture works end to end before we add more features.

## Personas

**Home gardener: Ana, 42.** She has a back garden with 4 raised beds and a
greenhouse. She plans on a laptop in the evening and checks her phone while
she is in the garden, sometimes with dirty gloves and in bright sun. Her goal
is to remember what she planted, where and when. Her constraints are little
free time, one-handed phone use outdoors, and no patience for set-up.

**Gardening business: Rui, 35, owner of a 3-person garden-care company.** He
maintains 20–40 client gardens. He keeps a record per site on a desktop in the
office. His crew records work on phones on site. His goal is to know, for each
client garden, what is planted in each bed. His constraints are many gardens
with similar bed names ("Front bed"), names that must be clear at a glance,
and a phone signal on site that is usually, but not always, good.

Both personas use the same flows in this slice. A business models each client
site as one garden. Garden sharing (decision 7) and business-only features
(clients, jobs) come later.

## Success measures

The slice is successful when all of these are true:

| #   | Measure                                                                                                                  | Target                                                                | How we measure                                             |
| --- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- | ---------------------------------------------------------- |
| S1  | New users go from the sign-in screen to their first saved planting without help, including the trip to their email inbox | ≥ 8 of 10 test users, median ≤ 3 minutes                              | Moderated test: 5 home gardeners, 5 business users         |
| S2  | A business user finds the plantings of a named bed in a named garden, with 20 gardens in the account                     | ≥ 9 of 10 attempts in ≤ 20 seconds                                    | Same moderated test, seeded account                        |
| S3  | Data saved on one client (web or mobile) shows on the other client after sign-in or refresh                              | 100% of the [spec](../specs/0002-walking-skeleton.md) sync tests pass | Automated tests WS-40, WS-41                               |
| S4  | Every acceptance criterion in the spec has a passing test                                                                | 100%                                                                  | `just ci` (docs-check)                                     |
| S5  | The sign-in code email arrives after the user asks for it                                                                | ≥ 95 of 100 requests within 60 seconds                                | Timed test sign-ins to Gmail, Outlook and iCloud addresses |

## Non-goals

- Tasks, inventory, harvests, clients or jobs.
- Sharing a garden with other users (decision 7) and garden visibility
  settings (decision 8).
- All knowledge content: plant database, pests, seasonal guidance. A plant is
  free text in this slice.
- Bed sizes, maps, layouts or photos.
- Offline editing. The app shows a clear error when it cannot reach the server.
- Passwords, and so password reset. Sign-in is by emailed code (see
  decisions).
- Social sign-in (Google, Apple) and phone-number (SMS) sign-in.
- Account deletion. It is a follow-up slice that must ship before any App
  Store release (see decisions).
- Search, sort options, filters, import or export.
- Native app store release. The mobile target is the Lynx bundle in a host app.

## Decisions

Decided in review of this brief (AXFF-162):

1. **Account deletion is a follow-up slice.** A user must be able to delete
   their own account, and all its gardens, beds and plantings, from inside the
   app. Apple requires this for any app that lets users sign up. It is not
   needed to prove the architecture, so it ships as its own small slice before
   any App Store release.
2. **No account types.** Home gardeners and businesses use the same kind of
   account. Working together happens by sharing gardens (decision 7), not
   through company or team accounts.
3. **Online only.** We expect crews to have signal most of the time, so
   offline editing stays out. If tests or support show crews often lose
   signal, we raise it as a new slice.
4. **The UI says "bed".** A bed is any named growing space that is cared
   for as one: a raised bed, a row, a greenhouse bench or a group of pots. The
   empty state names these examples so users know what a bed is. Users name
   each bed as they like, for example "Raised bed 2". (Changed in AXFF-170,
   garden model brief 0003: the first version said "plot". "Plot" is no longer
   a UI word, so it cannot mean two things.)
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
   | Editor | View, and add, edit, archive and restore beds and plantings       |
   | Viewer | View the garden, its beds and plantings; change nothing           |

   Deleting follows the delete rule of the garden model (brief 0003, BED-022):
   archive first, then delete only from the archive, and only the owner
   deletes. (Changed in AXFF-170: the first version let an editor delete.)

   Everyone with a role on a garden, viewers included, sees who else has a
   role on it and which role. Accounts have no names yet, so each person shows
   as their email address. People who see a public garden without a role do
   not see this list.

## Open questions

None for this slice.
