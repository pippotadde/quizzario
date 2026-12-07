// PWA end to end: installability, offline start from the service worker caches, logout, and a
// subject that was never opened online. Each test registers one user (see helpers.js budget).
const { test, expect } = require("@playwright/test");
const { appReady, register, login, collectErrors, answerOne } = require("./helpers");

test.use({ serviceWorkers: "allow" });

const UNREACHABLE = "Server non raggiungibile per ora, i progressi restano salvati su questo dispositivo.";
const LOAD_ERROR = "Non riesco a scaricare i contenuti. Controlla la connessione e riprova.";
// Chromium logs the 401 of a signed-out start, and failed fetches while offline, as console errors.
const SIGNED_OUT = /Failed to load resource: the server responded with a status of 401/;
const NETWORK = /Failed to load resource|net::ERR_|Failed to fetch|NetworkError|status of 401/i;
// Errors that are not expected: console errors matching SIGNED_OUT anywhere, or NETWORK in the offline
// phase (entries from index `from` up to `to`); page errors always count.
const real = (errors, from = errors.length, to = errors.length) =>
  errors.filter((e, i) => !(e.startsWith("console: ") && (i >= from && i < to ? NETWORK : SIGNED_OUT).test(e)));

// Waits until the service worker controls the page (reloading once it has activated), app running.
async function swReady(page) {
  await page.evaluate(() => navigator.serviceWorker.ready);
  for (let i = 0; i < 5; i++) {
    await page.reload();
    await appReady(page);
    if (await page.evaluate(() => navigator.serviceWorker.controller !== null)) return;
  }
  throw new Error("the service worker never took control of the page");
}

const cacheKeys = (page, name) => page.evaluate(async name => (await (await caches.open(name)).keys()).map(r => r.url), name);

test("the app is installable: manifest, icons, a controlling service worker", async ({ page, request }) => {
  const errors = collectErrors(page);
  await register(page);
  expect(await page.locator('link[rel="manifest"]').count()).toBe(1);
  const res = await request.get("/manifest.webmanifest");
  expect(res.status()).toBe(200);
  const manifest = await res.json();
  expect(manifest.name).toBe("Quizzario");
  expect(manifest.icons.length).toBeGreaterThan(0);
  for (const icon of manifest.icons) {
    const r = await request.get(new URL(icon.src, "http://localhost:8787/").pathname);
    expect(r.status(), icon.src).toBe(200);
    expect(r.headers()["content-type"]).toContain("image/png");
  }
  const sw = await request.get("/sw.js");
  expect(sw.status()).toBe(200);
  expect(sw.headers()["cache-control"]).toContain("no-cache");
  await swReady(page);
  const names = await page.evaluate(() => caches.keys());
  expect(names.filter(n => n.startsWith("qz-shell-"))).toHaveLength(1);
  expect(real(errors)).toEqual([]);
});

test("offline, the app starts from the cache and keeps answers until the network is back", async ({ page, context, browser }) => {
  const errors = collectErrors(page);
  const code = await register(page);
  const n1 = await answerOne(page);
  await swReady(page);
  await expect.poll(async () => (await cacheKeys(page, "qz-content")).some(u => new URL(u).pathname.startsWith("/content/reti."))).toBe(true);
  const offlineFrom = errors.length;
  await context.setOffline(true);
  await page.reload();
  await appReady(page);
  await expect(page.locator("#syncNote")).toHaveText(UNREACHABLE);
  const n2 = await page.evaluate(() => { const q = __qz.QUIZ[1]; __qz.start([q], { label: "t" }); __qz.answer(q.a); return q.n; });
  expect(await page.evaluate(n => !!__qz.hist(n), n2)).toBe(true);
  const put = page.waitForResponse(r => r.url().includes("/api/progress/reti") && r.request().method() === "PUT" && r.ok(), { timeout: 60000 });
  await context.setOffline(false);
  await put;
  const offlineTo = errors.length;
  const ctx = await browser.newContext({ baseURL: "http://localhost:8787", serviceWorkers: "block" });
  const other = await ctx.newPage();
  await login(other, code);
  for (const n of [n1, n2]) await expect.poll(() => other.evaluate(n => !!__qz.hist(n), n)).toBe(true);
  await ctx.close();
  expect(real(errors, offlineFrom, offlineTo)).toEqual([]);
});

test("logout empties the content cache and an offline start shows the network error", async ({ page, context }) => {
  const errors = collectErrors(page);
  await register(page);
  await swReady(page);
  await expect.poll(async () => (await cacheKeys(page, "qz-content")).length).toBeGreaterThan(0);
  const out = page.waitForResponse(r => new URL(r.url()).pathname === "/api/logout");
  await Promise.all([page.waitForEvent("load"), page.locator("#accOut").click()]);
  expect((await (await out).allHeaders())["clear-site-data"]).toBe('"cache"');
  await expect(page.locator("#gate")).toBeVisible();
  expect(await cacheKeys(page, "qz-content")).toEqual([]);
  const offlineFrom = errors.length;
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText(LOAD_ERROR)).toBeVisible();
  expect(await page.evaluate(() => window.__qz)).toBeUndefined();
  expect(real(errors, offlineFrom)).toEqual([]);
});

test("a subject never opened online cannot open offline: retry screen, no reload loop", async ({ page, context }) => {
  const errors = collectErrors(page);
  await register(page);
  await swReady(page);
  const offlineFrom = errors.length;
  await context.setOffline(true);
  await page.evaluate(() => localStorage.setItem("quizApp.subject", "fisica2"));
  let loads = 0;
  page.on("load", () => { loads++; });
  await page.reload();
  await expect(page.getByText(LOAD_ERROR)).toBeVisible();
  await expect(page.getByRole("button", { name: "Riprova" })).toBeVisible();
  const settled = loads;
  await page.waitForTimeout(3000);
  expect(loads).toBe(settled);
  expect(real(errors, offlineFrom)).toEqual([]);
});

test("a /api/me that hangs does not block the owner: the app starts offline after the timeout", async ({ page, context }) => {
  const errors = collectErrors(page);
  await register(page);
  await swReady(page);
  await expect.poll(async () => (await cacheKeys(page, "qz-content")).length).toBeGreaterThan(0);
  const slowFrom = errors.length;
  // Held well past the 4 s limit; the app aborts it, then the route is released at the end.
  await context.route("**/api/me", async route => {
    await new Promise(r => setTimeout(r, 30000));
    await route.continue().catch(() => {});
  });
  // When the app asked for /api/me (page clock): the limit is measured from there, not from the reload.
  await page.addInitScript(() => {
    const f = window.fetch;
    window.fetch = (...a) => {
      if (String(a[0]) === "/api/me") window.__meAt ??= performance.now();
      return f(...a);
    };
  });
  await page.reload();
  await page.waitForFunction(() => !!window.__qz, null, { timeout: 10000 });
  const elapsed = await page.evaluate(() => performance.now() - window.__meAt);
  await expect(page.locator("#home")).toBeVisible();
  expect(elapsed).toBeGreaterThanOrEqual(3900);
  // The upper bound only shows the app did not wait for the route's 30 s; it is loose because
  // under a loaded full suite the start after the timeout can take a few seconds more.
  expect(elapsed).toBeLessThan(8000);
  await expect(page.locator("#gate")).toBeHidden();
  await context.unrouteAll({ behavior: "ignoreErrors" });
  expect(real(errors, slowFrom)).toEqual([]);
});

// Check only: no code changes whatever the result. Reported through test.info() and the console.
test("Mappa offline (check only)", async ({ page, context }) => {
  await register(page);
  await swReady(page);
  await context.setOffline(true);
  await page.reload();
  await appReady(page);
  await page.evaluate(() => __qz.openMappa(null));
  const ready = await page.waitForFunction(() => __qz.mapReady === true, null, { timeout: 8000 }).then(() => true, () => false);
  const result = "Mappa offline: " + (ready ? "yes" : "no");
  console.log(result);
  test.info().annotations.push({ type: "result", description: result });
});

test("legal pages open offline", async ({ page, context }) => {
  await register(page);
  await swReady(page);
  await context.setOffline(true);
  await page.goto("/crediti");
  await expect(page.locator("h1")).toHaveText("Crediti");
  await context.setOffline(false);
});
