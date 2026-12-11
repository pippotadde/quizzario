// Web app end to end: dist/web on the Worker (`wrangler dev`, local D1): sign-up and sign-in,
// sync between devices, logout, expired sessions, content only with a session, the Mappa,
// security headers, own fonts, and no request leaving the origin.
const { test, expect, request: pwRequest } = require("@playwright/test");
const { readFileSync, readdirSync } = require("node:fs");
const { join } = require("node:path");
const { INVITE, CODE_RE, appReady, register, login, collectErrors, answerOne } = require("./helpers");

const APP_CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const SYNCED = "Progressi sincronizzati su tutti i tuoi dispositivi.";
// Waits that hang on API answers in a row: SYNCED after a sign-in needs a GET and often a PUT of
// /api/progress, the expired-session screen the 401 of a PUT sent 800 ms after the answer, an export
// a PUT and then /api/export. With 4 workers on one wrangler dev each request was measured at
// 0.4–4 s, so the default 5 s is not always enough.
const SLOW_SERVER = { timeout: 15000 };
const INVALID_CODE = "Codice non valido. Controlla di averlo scritto bene.";
const SESSION_EXPIRED = "Sessione scaduta: entra di nuovo con il tuo codice.";
const LOAD_ERROR = "Non riesco a scaricare i contenuti. Controlla la connessione e riprova.";
const DIST = join(__dirname, "..", "..", "dist", "web");

// Chromium logs every non-2xx fetch as a console error: the 401 of /api/me on the sign-in screen is expected.
const SIGNED_OUT = /Failed to load resource: the server responded with a status of 401/;
const real = errors => errors.filter(e => !SIGNED_OUT.test(e));

const hasHist = (page, n) => page.evaluate(n => !!__qz.hist(n), n);

// Opens the first Fisica 2 course chapter that has formulas; resolves with the chapter element.
async function openMathChapter(page) {
  await page.evaluate(() => localStorage.setItem("quizApp.subject", "fisica2"));
  await page.reload();
  await appReady(page);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  const id = await page.evaluate(() => Object.values(__qz.CO_BY).find(c => JSON.stringify(c.body).includes("<math")).id);
  await page.evaluate(id => __qz.openCorso(id), id);
  const art = page.locator("#coBody .co-ch");
  await expect(art.locator("math").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return art;
}

test("invite link registers, shows the code once and strips the fragment", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/#invito=" + INVITE);
  await expect(page.locator("#gateReg")).toBeVisible();
  expect(page.url()).not.toContain("invito");
  await page.locator("#gateReg").click();
  const code = (await page.locator("#gateNew").textContent()).trim();
  expect(code).toMatch(CODE_RE);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Scarica come file" }).click()]);
  expect(download.suggestedFilename()).toBe("quizzario-codice.txt");
  expect(readFileSync(await download.path(), "utf8")).toContain(code);
  await page.getByRole("button", { name: "Ho salvato il codice, continua" }).click();
  await appReady(page);
  expect(await page.evaluate(() => localStorage.getItem("quizWeb.code"))).toBe(code);
  expect(real(errors)).toEqual([]);
});

test("without an invite only sign-in is offered and no content is in the page", async ({ page }) => {
  const errors = collectErrors(page);
  const content = [];
  page.on("request", r => { if (new URL(r.url()).pathname.startsWith("/content/")) content.push(r.url()); });
  await page.goto("/");
  await expect(page.locator("#gate")).toBeVisible();
  await expect(page.getByRole("button", { name: "Registrati" })).toHaveCount(0);
  for (const name of ["Privacy", "Termini", "Crediti"]) await expect(page.locator("#gate").getByRole("link", { name })).toBeVisible();
  expect(await page.evaluate(() => typeof window.__qz)).toBe("undefined");
  expect(content).toEqual([]);
  expect(real(errors)).toEqual([]);
});

test("a wrong code shows the generic message", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  await page.locator("#gateCode").fill("QR-0000-0000-0000");
  await page.locator("#gateIn").click();
  await expect(page.locator("#gateErr")).toHaveText(INVALID_CODE);
  await expect(page.locator("#gate")).toBeVisible();
  expect(real(errors)).toEqual([]);
});

test("progress follows the code to a second device", async ({ page, browser }) => {
  const errors = collectErrors(page);
  const code = await register(page);
  const n = await answerOne(page);
  const ctx = await browser.newContext(); const other = await ctx.newPage();
  const errors2 = collectErrors(other);
  await login(other, code);
  await expect.poll(() => hasHist(other, n)).toBe(true);
  expect(real(errors.concat(errors2))).toEqual([]);
  await ctx.close();
});

test("content is served only with a session", async ({ page, baseURL }) => {
  const errors = collectErrors(page);
  await register(page);
  const url = await page.evaluate(() => performance.getEntriesByType("resource").map(e => e.name).find(u => new URL(u).pathname.startsWith("/content/")));
  expect(url).toBeTruthy();
  const anon = await pwRequest.newContext({ baseURL });
  expect((await anon.get(url)).status()).toBe(401);
  await anon.dispose();
  const res = await page.request.get(url);
  expect(res.status()).toBe(200);
  expect(res.headers()["cache-control"]).toContain("private");
  expect(real(errors)).toEqual([]);
});

test("logout clears local progress and the code", async ({ page }) => {
  const errors = collectErrors(page);
  const code = await register(page);
  await answerOne(page);
  await page.reload(); // back to Oggi, where the Account panel is
  await appReady(page);
  const device = await page.evaluate(() => localStorage.getItem("quizReti.device"));
  expect(device).toBeTruthy();
  // location.replace("/") on the same URL: wait for the new document, not for the URL
  await Promise.all([page.waitForEvent("load"), page.locator("#accOut").click()]);
  await expect(page.locator("#gate")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("quizReti.device"))).toBeNull(); // S12
  const webKeys = () => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("quizWeb.")));
  expect(await webKeys()).toEqual([]);
  await page.reload();
  await expect(page.locator("#gate")).toBeVisible();
  expect(await webKeys()).toEqual([]);
  // B19: signing in again on the same browser gives back the same device id
  await login(page, code);
  expect(await page.evaluate(() => __qz.DEVICE)).toBe(device);
  expect(real(errors)).toEqual([]);
});

test("export downloads the account data", async ({ page }) => {
  const errors = collectErrors(page);
  await register(page);
  await answerOne(page);
  await page.reload(); // back to Oggi, where the Account panel is
  await appReady(page);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Scarica i miei dati" }).click()]);
  expect(download.suggestedFilename()).toBe("quizzario-export.json");
  const data = JSON.parse(readFileSync(await download.path(), "utf8"));
  expect(data.app).toBe("quizzario");
  expect(typeof data.user.createdAt).toBe("number");
  expect(data.progress.reti).toBeTruthy();
  await expect(page.locator(".toast", { hasText: "Dati scaricati" })).toBeVisible();
  expect(real(errors)).toEqual([]);
});

test("export with an expired session says so and keeps the local data", async ({ page }) => {
  const errors = collectErrors(page);
  await register(page);
  await answerOne(page);
  await page.reload(); // back to Oggi, where the Account panel is
  await appReady(page);
  const webKeys = () => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("quizWeb.")).sort());
  const before = await webKeys();
  expect(before.length).toBeGreaterThan(1);
  await page.context().clearCookies();
  await page.getByRole("button", { name: "Scarica i miei dati" }).click();
  await expect(page.locator(".toast", { hasText: SESSION_EXPIRED })).toBeVisible(SLOW_SERVER);
  expect(await webKeys()).toEqual(before);
  expect(real(errors).filter(e => !/status of 401/.test(e))).toEqual([]);
});

test("account deletion needs CANCELLA and removes the account everywhere", async ({ page }) => {
  const errors = collectErrors(page);
  const code = await register(page);
  await answerOne(page);
  await page.reload(); // back to Oggi, where the Account panel is
  await appReady(page);
  await page.getByRole("button", { name: "Cancella account" }).click();
  await expect(page.locator("#delConfirm")).toContainText("su tutti i dispositivi. Sugli altri dispositivi la copia locale sparisce al prossimo accesso. Non si può annullare."); // S17
  const yes = page.getByRole("button", { name: "Cancella per sempre" });
  await expect(page.locator("#delWord")).toBeFocused();
  await page.locator("#delWord").fill("ciao");
  await expect(yes).toBeDisabled();
  await page.locator("#delWord").fill("cancella");
  await expect(yes).toBeEnabled();
  // hold the DELETE: while it is pending the whole panel must be inert
  let release;
  const held = new Promise(res => { release = res; });
  let seen;
  const pending = new Promise(res => { seen = res; });
  await page.route("**/api/me", async route => {
    if (route.request().method() !== "DELETE") return route.fallback();
    seen();
    await held;
    await route.fallback();
  });
  await yes.click();
  await pending;
  for (const sel of ["#delWord", "#delYes", "#delNo", "#accOut", "#accExport", "#accDel"]) await expect(page.locator(sel)).toBeDisabled();
  await Promise.all([page.waitForEvent("load"), Promise.resolve().then(release)]);
  await expect(page.locator("#gate")).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("quizWeb.")))).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem("quizReti.device"))).toBeNull(); // S12
  expect(await page.evaluate(() => caches.keys())).not.toContain("qz-content");
  await page.locator("#gateCode").fill(code);
  await page.locator("#gateIn").click();
  await expect(page.locator("#gateErr")).toHaveText(INVALID_CODE);
  expect(real(errors).filter(e => !/status of 401/.test(e))).toEqual([]);
});

test("deleting the account while the unsent-progress question is open: «Esci lo stesso» does nothing", async ({ page }) => {
  const errors = collectErrors(page);
  await register(page);
  await page.reload(); // Oggi, where the Account panel is
  await appReady(page);
  // every progress upload fails, so the answer stays unsent and «Esci» asks
  await page.route("**/api/progress/**", route => route.request().method() === "PUT" ? route.abort() : route.fallback());
  await page.evaluate(() => __qz.setHist(__qz.QUIZ[0].n, { ok: 1, ko: 0, last: 1, at: Date.now() })); // stays on Oggi
  await page.locator("#accOut").click();
  await expect(page.locator("#logoutConfirm")).toBeVisible();
  const logouts = [];
  page.on("request", r => { if (r.url().endsWith("/api/logout")) logouts.push(r.method()); });
  let release;
  const held = new Promise(res => { release = res; });
  let seen;
  const pending = new Promise(res => { seen = res; });
  await page.route("**/api/me", async route => {
    if (route.request().method() !== "DELETE") return route.fallback();
    seen();
    await held;
    await route.fallback();
  });
  await page.getByRole("button", { name: "Cancella account" }).click();
  await page.locator("#delWord").fill("CANCELLA");
  await page.getByRole("button", { name: "Cancella per sempre" }).click();
  await pending;
  // the question closed as «Annulla»; its buttons do nothing even if reached (e.g. by a script)
  await expect(page.locator("#logoutConfirm")).toBeHidden();
  await page.evaluate(() => { document.getElementById("logoutYes").click(); document.getElementById("logoutNo").click(); });
  await expect(page.locator("#accOut")).toBeDisabled();
  await Promise.all([page.waitForEvent("load"), Promise.resolve().then(release)]);
  await expect(page.locator("#gate")).toBeVisible();
  expect(logouts).toEqual([]);
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("quizWeb.")))).toEqual([]);
  expect(real(errors).filter(e => !/status of 401|net::ERR_FAILED|Failed to load resource/.test(e))).toEqual([]);
});

// Holds requests matching `match` until release(); seen resolves at the first one.
function hold(page, glob, match) {
  let release, seen;
  const held = new Promise(res => { release = res; });
  const pending = new Promise(res => { seen = res; });
  return page.route(glob, async route => {
    if (!match(route.request())) return route.fallback();
    seen();
    await held;
    await route.fallback().catch(() => {}); // the page may be gone by then
  }).then(() => ({ release, pending }));
}

// The deletion must not start once a logout is past its question: «Cancella per sempre» stays disabled
// and does nothing even if reached, so no DELETE can fail with 401 and resume the store after logout.
async function deletionBlocked(page, deletes) {
  await page.getByRole("button", { name: "Cancella account" }).click();
  await page.locator("#delWord").fill("CANCELLA");
  await expect(page.locator("#delYes")).toBeDisabled();
  await page.evaluate(() => { const b = document.getElementById("delYes"); b.disabled = false; b.click(); });
  await page.waitForTimeout(300);
  expect(deletes).toEqual([]);
}

// One account for both cases (registrations are rate-limited): first the upload, then the logout request.
test("while a logout uploads or ends the session, the account deletion cannot start", async ({ page }) => {
  const errors = collectErrors(page);
  const code = await register(page);
  await page.reload(); // Oggi, where the Account panel is
  await appReady(page);
  const deletes = [];
  page.on("request", r => { if (r.method() === "DELETE") deletes.push(r.url()); });
  const webKeys = () => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("quizWeb.")));

  // 1. «Esci» is uploading unsent progress
  await page.evaluate(() => __qz.setHist(__qz.QUIZ[0].n, { ok: 1, ko: 0, last: 1, at: Date.now() }));
  const putHeld = await hold(page, "**/api/progress/**", r => r.method() === "PUT");
  await page.locator("#accOut").click();
  await putHeld.pending;
  await deletionBlocked(page, deletes);
  await Promise.all([page.waitForEvent("load"), Promise.resolve().then(putHeld.release)]);
  await expect(page.locator("#gate")).toBeVisible();
  expect(await webKeys()).toEqual([]);
  await page.unrouteAll({ behavior: "ignoreErrors" });

  // 2. «Esci lo stesso» sent the logout request
  await login(page, code);
  await page.route("**/api/progress/**", route => route.request().method() === "PUT" ? route.abort() : route.fallback());
  await page.evaluate(() => __qz.setHist(__qz.QUIZ[1].n, { ok: 1, ko: 0, last: 1, at: Date.now() }));
  const logoutHeld = await hold(page, "**/api/logout", () => true);
  await page.locator("#accOut").click();
  await page.getByRole("button", { name: "Esci lo stesso" }).click();
  await logoutHeld.pending;
  await deletionBlocked(page, deletes);
  await Promise.all([page.waitForEvent("load"), Promise.resolve().then(logoutHeld.release)]);
  await expect(page.locator("#gate")).toBeVisible();
  expect(deletes).toEqual([]);
  expect(await webKeys()).toEqual([]);
  expect(real(errors).filter(e => !/net::ERR_FAILED|Failed to load resource/.test(e))).toEqual([]);
});

test("an expired session keeps local answers and asks to sign in again", async ({ page, browser }) => {
  const errors = collectErrors(page);
  const code = await register(page);
  await expect(page.locator("#syncNote")).toHaveText(SYNCED, SLOW_SERVER);
  await page.context().clearCookies();
  const n = await page.evaluate(() => { const q = __qz.QUIZ[0]; __qz.start([q], { label: "t" }); __qz.answer(q.a); return q.n; });
  await expect(page.locator("#gate")).toBeVisible(SLOW_SERVER);
  await expect(page.locator("#gate")).toContainText("La sessione è scaduta", SLOW_SERVER);
  // the sign-in screen over the running app: after the login the page reloads
  await page.locator("#gateCode").fill(code);
  await Promise.all([page.waitForEvent("load"), page.locator("#gateIn").click()]);
  await appReady(page);
  expect(await hasHist(page, n)).toBe(true);
  await expect(page.locator("#syncNote")).toHaveText(SYNCED, SLOW_SERVER);
  // on the server too
  const ctx = await browser.newContext(); const other = await ctx.newPage();
  await login(other, code);
  await expect.poll(() => hasHist(other, n)).toBe(true);
  await ctx.close();
  expect(real(errors)).toEqual([]);
});

test("an expired session signed in as someone else does not upload the old account's answers", async ({ page, browser }) => {
  const errors = collectErrors(page);
  const codeA = await register(page);
  const n = await answerOne(page);
  // B, on another device
  const ctxB = await browser.newContext(); const pageB = await ctxB.newPage();
  const codeB = await register(pageB);
  await ctxB.close();
  await page.context().clearCookies();
  await page.evaluate(() => { const q = __qz.QUIZ[1]; __qz.start([q], { label: "t" }); __qz.answer(q.a); });
  await expect(page.locator("#gate")).toContainText("La sessione è scaduta", SLOW_SERVER);
  // B signs in at A's expired sign-in screen (shared PC): the reload must not send A's progress
  await page.locator("#gateCode").fill(codeB);
  await Promise.all([page.waitForEvent("load"), page.locator("#gateIn").click()]);
  await appReady(page);
  await expect(page.locator("#syncNote")).toHaveText(SYNCED, SLOW_SERVER);
  expect(await hasHist(page, n)).toBe(false);
  expect(await page.evaluate(() => localStorage.getItem("quizWeb.code"))).toBe(codeB);
  for (const [code, has] of [[codeB, false], [codeA, true]]) {
    const ctx = await browser.newContext(); const other = await ctx.newPage();
    await login(other, code);
    await expect(other.locator("#syncNote")).toHaveText(SYNCED, SLOW_SERVER);
    expect(await hasHist(other, n)).toBe(has);
    await ctx.close();
  }
  expect(real(errors)).toEqual([]);
});

test("another account on the same browser does not inherit local progress", async ({ page, browser }) => {
  const errors = collectErrors(page);
  const codeA = await register(page);
  const n = await answerOne(page);
  const deviceA = await page.evaluate(() => __qz.DEVICE);
  await page.context().clearCookies();
  const codeB = await register(page);
  expect(codeB).not.toBe(codeA);
  expect(await page.evaluate(() => __qz.DEVICE)).not.toBe(deviceA); // B19 and S12: one id per account
  await expect(page.locator("#syncNote")).toHaveText(SYNCED);
  expect(await hasHist(page, n)).toBe(false);
  // B's code survives the cleanup of A's local data
  expect(await page.evaluate(() => localStorage.getItem("quizWeb.code"))).toBe(codeB);
  await page.reload(); // Oggi, where the Account panel is
  await appReady(page);
  await expect(page.locator("#accCode")).toHaveText(codeB);
  const ctx = await browser.newContext(); const other = await ctx.newPage();
  await login(other, codeA);
  await expect.poll(() => hasHist(other, n)).toBe(true);
  await ctx.close();
  expect(real(errors)).toEqual([]);
});

test("the report box and the summary button do not promise that Claude reads them (B15)", async ({ page }) => {
  const errors = collectErrors(page);
  await register(page);
  await expect(page.locator("#report")).toHaveText("Copia il riepilogo");
  await expect(page.locator("#qrep .rep-i")).toHaveText("Resta salvata nei tuoi progressi, la vedi solo tu. Per farla correggere scrivi a filippo.taddei.dev@gmail.com.");
  await page.evaluate(() => { const q = __qz.QUIZ[0]; __qz.start([q], { label: "t" }); });
  await page.locator("#rpOpen").click();
  await expect(page.locator("#qrep")).toBeVisible();
  await expect(page.locator("#qrep")).not.toContainText("Claude");
  expect(real(errors)).toEqual([]);
});

test("the copied-summary toast does not send the user to a chat", async ({ page }) => {
  const errors = collectErrors(page);
  await register(page);
  await page.locator("#report").click();
  await expect(page.locator(".toast")).toHaveText("Riepilogo copiato negli appunti");
  expect(real(errors)).toEqual([]);
});

test("the Mappa loads from /mappa in a sandboxed iframe", async ({ page }) => {
  const errors = collectErrors(page);
  await register(page);
  await page.evaluate(() => __qz.openMappa(null));
  await page.waitForFunction(() => __qz.mapReady === true);
  const iframe = page.locator("#mappa iframe");
  await expect(iframe).toHaveAttribute("sandbox", "allow-scripts");
  expect(await iframe.getAttribute("src")).toMatch(/\/mappa$/);
  const frame = page.frames().find(f => new URL(f.url()).pathname === "/mappa");
  expect(frame).toBeTruthy();
  expect(await frame.evaluate(async () => { await document.fonts.ready; return document.fonts.check("16px 'IBM Plex Sans'"); })).toBe(true);
  expect(real(errors).filter(e => /Content Security Policy/i.test(e))).toEqual([]);
  expect(real(errors)).toEqual([]);
});

const savedState = page => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith("quizWeb.")).sort().map(k => [k, localStorage.getItem(k)])));
const quizVisible = page => page.evaluate(() => !document.getElementById("quiz").hidden);

test("messages that do not come from the Mappa frame are ignored", async ({ page }) => {
  const errors = collectErrors(page);
  await register(page);
  expect(await page.evaluate(() => __qz.SUBJECT.hasMappa)).toBe(true);
  await page.evaluate(() => __qz.openMappa(null));
  await page.waitForFunction(() => __qz.mapReady === true);
  const n = await page.evaluate(() => __qz.QUIZ[0].n);
  const before = await savedState(page);
  await page.evaluate(n => {
    window.postMessage({ qzMap: 1, type: "quiz", ids: [n], title: "x" }, "*");
    window.postMessage({ qzMap: 1, type: "seen", id: "x" }, "*");
  }, n);
  await page.waitForTimeout(500);
  expect(await quizVisible(page)).toBe(false);
  expect(await page.evaluate(() => __qz.S.ms.x)).toBeUndefined();
  expect(await savedState(page)).toEqual(before);
  expect(real(errors)).toEqual([]);
});

test("malformed messages from the Mappa frame do not break the app", async ({ page }) => {
  const errors = collectErrors(page);
  await register(page);
  expect(await page.evaluate(() => __qz.SUBJECT.hasMappa)).toBe(true);
  await page.evaluate(() => __qz.openMappa(null));
  await page.waitForFunction(() => __qz.mapReady === true);
  const frame = page.frames().find(f => new URL(f.url()).pathname === "/mappa");
  expect(frame).toBeTruthy();
  const n = await page.evaluate(() => __qz.QUIZ[0].n);
  const send = m => frame.evaluate(m => parent.postMessage(m, "*"), m);
  for (const m of [null, "x", { qzMap: 1 }, { qzMap: 1, type: "quiz", ids: "1" }, { qzMap: 1, type: "nav", id: {} }, { qzMap: 1, type: "seen", id: "" }]) await send(m);
  await page.waitForTimeout(500);
  expect(await quizVisible(page)).toBe(false);
  await expect(page.locator(".toast")).toHaveCount(0);
  await send({ qzMap: 1, type: "quiz", ids: [] });
  await expect(page.locator(".toast", { hasText: "Nessun quiz disponibile" })).toBeVisible();
  expect(await quizVisible(page)).toBe(false);
  await send({ qzMap: 1, type: "quiz", ids: [n], title: "T" });
  await expect.poll(() => quizVisible(page)).toBe(true);
  expect(await page.evaluate(() => __qz.R.opt.label)).toBe("Mappa · T");
  expect(real(errors)).toEqual([]);
});

test("security headers on the page, the Mappa and assets", async ({ request }) => {
  const page = await request.get("/");
  expect(page.headers()["content-security-policy"]).toBe(APP_CSP);
  expect(page.headers()["x-content-type-options"]).toBe("nosniff");
  const mappa = await request.get("/mappa");
  expect(mappa.status()).toBe(200);
  expect(mappa.headers()["content-security-policy"]).toContain("script-src 'sha256-");
  const asset = (await page.text()).match(/\/assets\/[^"]+\.js/)[0];
  const res = await request.get(asset);
  expect(res.status()).toBe(200);
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");
});

test("/mappa opened on its own runs with an opaque origin, without the app's storage", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/mappa");
  expect(await page.evaluate(() => window.origin)).toBe("null");
  expect(await page.evaluate(() => { try { localStorage.getItem("quizWeb.code"); return "readable"; } catch (e) { return "blocked"; } })).toBe("blocked");
  expect(real(errors).filter(e => /Content Security Policy/i.test(e))).toEqual([]);
});

test("no request leaves the origin", async ({ page, baseURL }) => {
  const errors = collectErrors(page);
  const code = await register(page);
  await page.context().clearCookies();
  await page.reload();
  const urls = [];
  page.on("request", r => urls.push(r.url()));
  await login(page, code);
  await openMathChapter(page);
  const origin = new URL(baseURL).origin;
  const http = urls.filter(u => /^https?:/.test(u));
  expect(http.length).toBeGreaterThan(0);
  expect(http.filter(u => new URL(u).origin !== origin)).toEqual([]);
  expect(real(errors)).toEqual([]);
});

test("own fonts load and formulas use STIX Two Math", async ({ page }, testInfo) => {
  const errors = collectErrors(page);
  await register(page);
  const art = await openMathChapter(page);
  expect(await page.evaluate(() => document.fonts.check("16px 'IBM Plex Sans'"))).toBe(true);
  expect(await page.evaluate(() => document.fonts.check("16px 'STIX Two Math'"))).toBe(true);
  if (testInfo.project.name === "phone") {
    const f = art.locator(".co-f").first();
    const shot = (await f.count()) ? f : art.locator("math").first();
    const path = "test-results/web-math-phone.png";
    await shot.screenshot({ path });
    await testInfo.attach("web-math-phone", { path, contentType: "image/png" });
  }
  expect(real(errors)).toEqual([]);
});

test("switching subject downloads the other subject's content", async ({ page }) => {
  const errors = collectErrors(page);
  await register(page);
  const content = [];
  page.on("request", r => { const p = new URL(r.url()).pathname; if (p.startsWith("/content/")) content.push(p); });
  await page.locator("#subjBtn").click();
  await expect(page.locator("#subjSheet")).toBeVisible();
  await Promise.all([page.waitForEvent("load"), page.locator("#subjSheet").getByRole("button", { name: "Fisica 2" }).click()]);
  await appReady(page);
  await expect(page.locator("#exOpen")).toBeVisible();
  expect(content.some(p => p.startsWith("/content/fisica2."))).toBe(true);
  expect(real(errors)).toEqual([]);
});

test("content download failure offers a retry", async ({ page }) => {
  const errors = collectErrors(page);
  await register(page);
  await page.route("**/content/**", r => r.abort());
  await page.reload();
  await expect(page.locator("#loadErr")).toContainText(LOAD_ERROR);
  await page.unroute("**/content/**");
  await page.getByRole("button", { name: "Riprova" }).click();
  await appReady(page);
  // the aborted download is the only expected error
  expect(real(errors).filter(e => !/net::ERR_FAILED|Failed to load resource/.test(e))).toEqual([]);
});

test("a content URL that is gone (404) reloads the page once, then offers a retry that reloads", async ({ page }) => {
  const errors = collectErrors(page);
  await register(page);
  // navigations, not load events: the reload can come before the first load event fires
  let loads = 0, gone = 0;
  page.on("framenavigated", f => { if (f === page.mainFrame()) loads++; });
  await page.route("**/content/**", r => { gone++; return r.fulfill({ status: 404, body: "" }); });
  await page.reload();
  // the first 404 reloads (a stale index.html after a redeploy); the same URL gone again: the retry screen
  await expect(page.locator("#loadErr")).toContainText(LOAD_ERROR);
  await expect.poll(() => loads).toBe(2);
  expect(gone).toBe(2);
  await page.unroute("**/content/**");
  // the same URL cannot come back by fetching it again: «Riprova» reloads (maybe a newer index.html)
  await page.evaluate(() => { window.__samePage = true; });
  await page.getByRole("button", { name: "Riprova" }).click();
  await appReady(page);
  expect(await page.evaluate(() => window.__samePage)).toBeUndefined();
  expect(gone).toBe(2);
  expect(real(errors).filter(e => !/status of 404/.test(e))).toEqual([]);
});

test("the app bundle carries no course content", async () => {
  const assets = readdirSync(join(DIST, "assets")).filter(f => f.endsWith(".js")).map(f => readFileSync(join(DIST, "assets", f), "utf8"));
  expect(assets.length).toBeGreaterThan(0);
  const files = readdirSync(join(DIST, "content")).filter(f => f.endsWith(".json"));
  expect(files.length).toBeGreaterThan(0);
  for (const f of files) {
    const q = JSON.parse(readFileSync(join(DIST, "content", f), "utf8")).quiz[0]?.q;
    if (!q) continue;
    for (const js of assets) expect(js.includes(q), `${f}: first quiz text in the bundle`).toBe(false);
  }
});

test("legal pages are public, script-free and linked from the sign-in screen", async ({ page, baseURL }) => {
  const PAGE_CSP = "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
  const errors = collectErrors(page);
  const urls = [];
  page.on("request", r => urls.push(r.url()));
  const noSideScroll = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.goto("/");
  await expect(page.locator("#gate")).toBeVisible();
  const [res] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname === "/privacy"),
    page.locator("#gate").getByRole("link", { name: "Privacy" }).click(),
  ]);
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.locator("h1")).toHaveText("Privacy");
  expect(res.headers()["content-security-policy"]).toBe(PAGE_CSP);
  await noSideScroll();
  await page.getByRole("link", { name: "← Torna all'app" }).click();
  await expect(page.locator("#gate")).toBeVisible();
  for (const [path, title] of [["/termini", "Termini d'uso"], ["/crediti", "Crediti"]]) {
    const r = await page.goto(path);
    expect(r.status(), path).toBe(200);
    expect(r.headers()["content-security-policy"], path).toBe(PAGE_CSP);
    await expect(page.locator("h1")).toHaveText(title);
    await noSideScroll();
  }
  expect(readFileSync(join(DIST, "robots.txt"), "utf8")).toBe("User-agent: *\nDisallow: /\n");
  expect(urls.filter(u => /^https?:/.test(u) && new URL(u).origin !== new URL(baseURL).origin)).toEqual([]);
  expect(real(errors)).toEqual([]);
});
