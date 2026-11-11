// All 109 Mappa cards render, every widget exists and survives interaction.
const { test, expect } = require("@playwright/test");
const { openSite, openMap } = require("./helpers");

test("tutte le schede della Mappa e i loro widget", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check, one viewport is enough");
  const errors = await openSite(page);
  await openMap(page);
  const frame = await (await page.locator("#mappa iframe").elementHandle()).contentFrame();
  const ids = await page.evaluate(() => Object.keys(__qz.MPT));
  expect(ids.length).toBe(109);
  const res = await frame.evaluate(async ids => {
    const out = []; let widgets = 0;
    const wait = () => new Promise(r => setTimeout(r, 0));
    for (const id of ids) {
      if (!PAGES[id]) { out.push(id + " missing in PAGES"); continue; }
      try {
        go(id);
        if (!panel.querySelector(".phead h2") || panel.querySelector(".phead h2").textContent !== PAGES[id].t) out.push(id + " title");
        for (const bl of PAGES[id].b || []) {
          if (bl[0] === "w" && !W[bl[1]]) out.push(id + " widget missing " + bl[1]);
          if (bl[0] === "go" && !PAGES[bl[1]]) out.push(id + " go to missing page " + bl[1]);
        }
        const ws = panel.querySelectorAll(".w"); widgets += ws.length;
        for (const w of ws) {
          for (const el of w.querySelectorAll("input,select")) {
            if (el.type === "range" || el.type === "number") el.value = el.max || el.value;
            else if (el.tagName === "SELECT" && el.options.length) el.selectedIndex = el.options.length - 1;
            el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }));
          }
          for (const b of [...w.querySelectorAll("button")].slice(0, 12)) b.click();
          await wait();
        }
        for (const v of panel.querySelectorAll(".vfi [data-ans]")) v.click();
      } catch (e) { out.push(id + ": " + e.message); }
    }
    return { out, widgets };
  }, ids);
  expect(res.out).toEqual([]);
  expect(res.widgets).toBe(29); // 29 widget instances of 19 types
  // reading a card is saved in S.ms
  expect(await page.evaluate(() => Object.keys(__qz.S.ms || {}).length)).toBeGreaterThanOrEqual(100);
  expect(errors).toEqual([]);
});

test("Mappa: Indietro torna alla home", async ({ page }) => {
  const errors = await openSite(page);
  await page.locator("#mapOpen").click();
  await page.waitForFunction(() => __qz.mapReady === true);
  await page.locator("#mapBack").click();
  await expect(page.locator("#home")).toBeVisible();
  expect(errors).toEqual([]);
});
