# 0003: Email-code sign-in with server-side sessions

Status: accepted

## Context

Spec 0002, product decision 5: no passwords; the user signs in with a 6-digit code sent by
email, and the first sign-in creates the account. A session lasts 30 days
from last use (WS-07). Sign-out must end it (WS-08). The web bundle runs in a
browser; the Lynx bundle runs in a native host app whose `fetch` has no
cookie or `credentials` support that we can rely on. S5 asks for the email
within 60 s for 95 of 100 requests.

## Options

- **Codes:** a hosted passwordless product (Auth0, Supabase Auth) or our own.
  The hosted ones do not offer WS-05 (5 tries end that code) and WS-06's exact
  limits, and their email copy and timing are partly outside our control.
- **Sessions:** signed JWTs or opaque tokens stored on the server. JWTs cannot
  be ended at sign-out without a deny list, which is a session table anyway.
- **Carrier:** one bearer token for both clients, or a cookie on web and a
  bearer token on native. A bearer token on web must live in script-readable
  storage.
- **Email:** Postmark, Amazon SES or Resend.

## Decision

- Our own code flow: codes are random 6 digits, stored only as
  HMAC-SHA256 with a server secret, valid 10 minutes, newest only, 5 tries.
  Limits are counted from the `sign_in_codes` table, so no extra rate-limit
  store is needed.
- Opaque 32-byte session tokens, stored as SHA-256, sliding 30-day expiry.
- Web: `HttpOnly; Secure; SameSite=Strict` cookie, same-origin API, plus an
  `X-Rooted-Client` header on writes. Native: `Authorization: Bearer`, token
  kept in the host app's secure storage.
- Email through a `Mailer` port. Production adapter: Postmark (transactional
  stream), chosen for delivery speed to large inbox providers. Tests and local
  runs use a file outbox.
- App Store review: a review email with a fixed, rotating code that works only
  during a review window, with a 20-try cap (details in the
  [technical spec](../design/0002-walking-skeleton-tech.md#47-app-store-review-sign-in)).
  Needs product sign-off before the first submission.

## Consequences

- Two session carriers on the server, one lookup. The web token is never
  readable by script.
- Sending the email inside the request makes a provider outage visible to the
  user at once, instead of a code that never arrives. The spec has no copy for
  that error yet; raised on AXFF-163.
- The code secret and session table are now security-critical. Rotating the
  code secret invalidates only codes in flight, not sessions.
