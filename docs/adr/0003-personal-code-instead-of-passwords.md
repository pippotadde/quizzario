# ADR 0003: A personal code and an invite link instead of passwords

- Status: accepted
- Date: 2026-11-11 (personal code); 2026-11-15 (invite link, user cap, deletion of inactive accounts)
- Recorded: 2026-12-04

## Context

The web app is for one class, not for the public. Students need to sync progress between their phone and their PC.
The app should hold no personal data: no name, no email, no IP address.
It runs on a free plan with no budget for sending emails, and with nobody to handle "I forgot my password" requests.
Many students reach the app from the same university network, so they can share one public IP address.

## Decision

**Registration only with the class invite.**
The invite is a link of the form `/#invito=<class invite>`, shared in the class group.
The invite sits in the URL fragment, so browsers never send it to the server logs or in the `Referer` header.
The app reads it once and removes it from the address bar with `history.replaceState`.
The Worker compares it in constant time with the secret `INVITE_CODE`.
If the secret is missing or shorter than 16 characters, registration is closed (fail closed).
Changing the secret disables the old link; existing accounts keep working.

**A personal code instead of a password.**
At registration the Worker creates a code `QR-XXXX-XXXX-XXXX`: 12 characters of Crockford base32, 60 random bits from `crypto.getRandomValues`.
The app shows it once, with "Copia" and "Scarica come file", and keeps it visible in the account panel of the settings.
To sign in on another device the student types the code. Case, dashes and spaces do not matter, and `O`, `I`, `L` are read as `0`, `1`, `1`.

**Only hashes on the server.**
D1 stores the HMAC-SHA256 of the code, keyed with the secret `HMAC_PEPPER`, so a copy of the database alone does not reveal any code.
The pepper is never rotated: rotating it would lock every student out.

**Sessions.**
A session token is 32 random bytes in the cookie `__Host-qz`, with `HttpOnly`, `Secure`, `SameSite=Strict` and `Path=/`.
D1 stores only its SHA-256. A session lasts 180 days and is renewed on use when fewer than 90 days are left.

**Limits.**

| What | Limit | Why |
| --- | --- | --- |
| Login, per code tried (key: HMAC of the code) | 5 per minute | Stops repeated guesses on one code without touching other students |
| Login, per IP | 300 per minute | Only mass scans; a full lecture hall behind one IP still gets in |
| Registration, per IP | 60 per minute | Stops creating accounts in bulk, on top of the invite |
| Users | 300 (`MAX_USERS`) | Keeps the app to one class and its load bounded; beyond it registration answers "full" |
| Inactive accounts | deleted after 90 days without use (`INACTIVE_MS`), by the nightly cron | No data kept for people who left |

The per-minute limits use the Cloudflare Rate Limiting binding.
The daily request brake that protects the free plan is a separate mechanism, described in [ADR 0001](0001-cloudflare-free-plan.md).

## Consequences

- The app stores no personal data. The privacy notice can say so plainly.
- Guessing is not practical. The main protection is the 60 bits of the code, not the rate limits:
  at 1,000 guesses per second for a year against 500 accounts, the chance of hitting any account is about 1 in 75,000.
- A lost code cannot be recovered: online progress is lost with it (local progress stays on the device).
  This is why the app insists on saving the code at registration and keeps it visible in the settings.
- Anyone with the invite link can register while there are free places. The invite is rotated if it leaks.
- The rate limits are approximate and counted per Cloudflare location, as the Cloudflare docs state. That is acceptable because they are not the main defence.
- The login error does not tell a malformed code from an unknown one: the app shows the same message for both.

## Alternatives considered

- **Email and password, or email links**: need personal data, an email service and a recovery flow.
- **A tight rate limit per IP**: would block a whole classroom behind one address. The limit per code tried does the targeted work instead.
- **Rate limits in a Durable Object**: exact, global counts and long windows, but one more class, more storage and one more hop on every login, with no real gain given the 60-bit codes. To revisit only if exact counts or long windows are ever needed.
- **A CAPTCHA (for example Turnstile)**: not added. The invite and the limits are enough; it can be added if there is abuse.

## How it evolved

- The original design (11/11) asked for a class code of at least 10 random characters, sent in a `classCode` field.
  The decision of 15/11 put it in an invite link. The code requires at least 16 characters and the field is `invite`.
- The original design kept the HMAC secret only as "never change, keep a copy". The Worker now also refuses to run register and login without it, instead of hashing with an empty key.

## Where it lives in the code

- `worker/src/lib/crypto.ts`: code generation and normalization, HMAC, SHA-256, tokens, constant-time compare.
- `worker/src/routes/auth.ts`: `POST /api/register`, `POST /api/login`, `POST /api/logout`, `GET /api/me`.
- `worker/src/lib/session.ts`: cookie, session check, renewal, `last_seen`.
- `worker/src/cron.ts`: deletion of inactive accounts and expired sessions.
- `worker/wrangler.jsonc`: rate limiters, `MAX_USERS`, cron schedule.
- `src/web/invite.ts`: reads and strips the invite.
- `src/web/gate.ts`: sign-in screen, the new code shown once, copy and download.
- `src/web/api.ts`: client of the auth routes and their error messages.
- Tests: `worker/test/register.test.ts`, `worker/test/login.test.ts`, `worker/test/crypto.test.ts`, `tests/unit/web.test.ts`, `tests/web/web.spec.js`.
