# Brief 0002: Walking skeleton (account, garden with plots, plantings list)

Spec: [specs/0002-walking-skeleton.md](../specs/0002-walking-skeleton.md) ·
Design: [design/0002-walking-skeleton.md](../design/0002-walking-skeleton.md)

## Problem

Growers track what is planted where in notebooks, spreadsheets and memory.
When a season gets busy, they lose track of which plot holds what and when it
went in. A gardening business has the same problem across many client sites.

Rooted has no product yet. This first slice is a **walking skeleton**: the
smallest set of user-visible behaviour that goes through every layer of the
system (sign-in, stored data, web and mobile clients). It answers one user
question: _"What is planted in each of my plots?"_ It also proves that the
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
with similar plot names ("Front bed"), names that must be clear at a glance,
and patchy mobile data on site.

Both personas use the same flows in this slice. A business models each client
site as one garden. Business-only features (clients, jobs, team members) come
later.

## Success measures

The slice is successful when all of these are true:

| #   | Measure                                                                                               | Target                                                                | How we measure                                     |
| --- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------- |
| S1  | New users go from the sign-up screen to their first saved planting without help                       | ≥ 8 of 10 test users, median ≤ 3 minutes                              | Moderated test: 5 home gardeners, 5 business users |
| S2  | A business user finds the plantings of a named plot in a named garden, with 20 gardens in the account | ≥ 9 of 10 attempts in ≤ 20 seconds                                    | Same moderated test, seeded account                |
| S3  | Data saved on one client (web or mobile) shows on the other client after sign-in or refresh           | 100% of the [spec](../specs/0002-walking-skeleton.md) sync tests pass | Automated tests WS-40, WS-41                       |
| S4  | Every acceptance criterion in the spec has a passing test                                             | 100%                                                                  | `just ci` (docs-check)                             |

## Non-goals

- Tasks, inventory, harvests, clients, jobs, team members or shared accounts.
- All knowledge content: plant database, pests, seasonal guidance. A plant is
  free text in this slice.
- Plot sizes, maps, layouts or photos.
- Offline editing. The app shows a clear error when it cannot reach the server.
- Password reset, social sign-in, email verification, account deletion (see
  open questions).
- Search, sort options, filters, import or export.
- Native app store release. The mobile target is the Lynx bundle in a host app.

## Open questions

1. **Account deletion.** Apple requires in-app account deletion for apps that
   offer sign-up. Do we add it before any store release? Proposed: yes, as its
   own small slice. It does not block this one.
2. **Password reset.** Locked-out users have no way back in this slice. That
   is acceptable for test users only. It must ship before a public beta.
3. **Business accounts.** Do businesses need a different account type later
   (company name, team members)? Assumed: no account type now; we add it in the
   clients/jobs slice.
4. **Offline use on site.** Rui's crew has patchy data. Offline editing is
   probably the first follow-up for businesses. We need research on how often
   crews have no signal.
5. **"Plot" or "bed" in the UI.** Many home gardeners say "bed". In the UK,
   "plot" can also mean a whole allotment, which is closer to our "garden".
   Assumed: the UI says "plot" and the empty state names examples ("a bed, row
   or greenhouse"). The S1 test checks whether users understand it; if 3 or
   more of 10 hesitate, we change the label.
