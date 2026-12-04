# Security policy

This document says how to report a security problem in Quizzario and what to expect after you report it.
The threats and the countermeasures are described in the [threat model](docs/security/threat-model.md).
Clauses are cited as Art. N.M: Art. 2.1 is the first clause of Art. 2.

## Art. 1 — Scope

1. This policy covers the code in this repository: the web app, the Worker, the build tools and the CI workflow.
2. It also covers the running instance of the web app, deployed from `main`.
3. It does not cover Cloudflare or GitHub themselves. Report problems in those platforms to them.
4. It does not cover the libraries this project uses. Report those upstream. If a library problem affects Quizzario, tell us too.
5. Mistakes in the course content (a wrong answer, a typo) are not security problems and are not handled under this policy. Do not post them in a public issue: tell the owner through the contact in the app's Privacy page.

## Art. 2 — How to report

1. Use GitHub's private vulnerability reporting: open the **Security** tab of this repository and choose **Report a vulnerability**.
2. If you cannot use GitHub, write to the contact email: filippo.taddei.dev@gmail.com.
3. Never report a vulnerability in a public issue, pull request or discussion, and do not publish it before it is fixed.

## Art. 3 — What to include

1. What the problem is and what an attacker could do with it.
2. The steps to reproduce it, with the requests or the code you used.
3. Where it happens: a file and line, a URL path, or an API route.
4. The browser and device, if the problem is in the app.
5. Whether you want to be credited by name when the fix is published.

## Art. 4 — Response times

1. Quizzario is maintained by one person. Everything in this article is best effort.
2. You get a first reply within 7 days.
3. The reply says whether the report is confirmed and what happens next.
4. When a fix is ready, it is merged into `main` and deployed. You are told before the problem is made public.
5. Please wait for the fix before you disclose the problem.

## Art. 5 — What not to do

1. Do not test on accounts that are not yours. Do not read, change or delete other people's data.
2. Do not try to exhaust the daily request brake or the rate limits, and do not run load or denial-of-service tests against the running instance.
   One person can stop the app for the whole class this way.
3. Do not try to obtain the course content without an invite, and do not copy or publish it.
4. Do not try to guess personal codes or invite links.
5. Test on your own computer instead. `npm run test:web` builds the web app and runs it on `wrangler dev` with a fresh local database and test secrets (`dev/web-e2e-server.mjs`).

## Art. 6 — Supported versions

1. Only `main` is supported, together with the instance deployed from it.
2. There are no releases and no older versions to patch.
