// Step 3.2: sending on hide/close, and a reset on one device against old unsent answers on another.
const { test, expect } = require("@playwright/test");
const { openSite } = require("./helpers");

const synced = page => page.waitForFunction(() => document.getElementById("syncNote").textContent.includes("sincronizzati"));

test("chiusura della pagina: le modifiche partono subito, una volta sola", async ({ page }) => {
  const errors = await openSite(page);
  await synced(page);
  const r = await page.evaluate(() => {
    const before = window.__stubSetCount || 0;
    __qz.markSaved(5, true);
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new PageTransitionEvent("pagehide"));
    const doc = JSON.parse(localStorage.getItem("claudeStub:data/users/dev-user/quizRetiProgress"));
    return { sets: window.__stubSetCount - before, on: doc.sv["5"].on, total: window.__stubSetCount };
  });
  expect([r.sets, r.on]).toEqual([1, true]);
  await page.waitForTimeout(1200); // the 800 ms push was cancelled by the flush
  expect(await page.evaluate(() => window.__stubSetCount)).toBe(r.total);
  expect(errors).toEqual([]);
});

test("reset sul PC, risposte vecchie non inviate sul telefono: non tornano, in nessun ordine", async ({ browser }, info) => {
  test.skip(info.project.name !== "pc", "data test");
  const stub = { serverDb: true, userId: "u-" + Date.now() + "-" + Math.random().toString(36).slice(2) };
  const open = async () => {
    const ctx = await browser.newContext(); const page = await ctx.newPage();
    const errors = await openSite(page, { stub }); await synced(page);
    return { ctx, page, errors };
  };
  const phone = await open(), pc = await open();
  const answer = (d, n) => d.page.evaluate(n => { __qz.store.recordOne(n, true); __qz.save(); }, n);
  const keys = d => d.page.evaluate(() => Object.keys(__qz.S.h).sort().join(","));
  const setOffline = (d, offline) => d.page.evaluate(([stub, offline]) => localStorage.setItem("claudeStub:config", JSON.stringify({ ...stub, offline })), [stub, offline]);

  await answer(phone, 1);
  await pc.page.waitForFunction(() => !!__qz.hist(1), null, { timeout: 5000 });
  await setOffline(phone, true);
  await answer(phone, 2); // never reaches the server while offline
  await phone.page.waitForTimeout(1000);
  await pc.page.evaluate(() => { __qz.store.resetAll(); __qz.store.recordOne(3, true); __qz.save(); });
  await pc.page.waitForTimeout(1000);
  // the phone comes back and at once writes its old copy over the server one
  await setOffline(phone, false);
  await phone.page.evaluate(() => __qz.store.flush());

  for (const d of [phone, pc]) {
    await d.page.waitForFunction(() => __qz.S.epoch === 1 && Object.keys(__qz.S.h).join() === "3", null, { timeout: 5000 });
  }
  await pc.page.waitForTimeout(1500); // settled: nobody brings 1 or 2 back
  for (const d of [phone, pc]) expect(await keys(d)).toBe("3");
  const server = await pc.page.evaluate(async u => (await (await fetch("/__db/" + encodeURIComponent("data/users/" + u + "/quizRetiProgress"))).json()).data, stub.userId);
  expect([server.epoch, Object.keys(server.h).join()]).toEqual([1, "3"]);
  expect(phone.errors.concat(pc.errors)).toEqual([]);
  await phone.ctx.close(); await pc.ctx.close();
});
