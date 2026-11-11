// Every quiz renders question, options and explanation (e, x, ng) with working Mappa and scene buttons.
const { test, expect } = require("@playwright/test");
const { openSite } = require("./helpers");

test("ogni quiz si apre con domanda, opzioni e spiegazione", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check, one viewport is enough");
  const errors = await openSite(page);
  const problems = await page.evaluate(() => {
    const out = [];
    for (const q of __qz.QUIZ) {
      __qz.start([q], { label: "test" });
      const keys = Object.keys(q.o);
      if (document.getElementById("qtext").textContent !== q.q) out.push(q.n + " question text");
      if (document.getElementById("qchoices").querySelectorAll(".choice").length !== keys.length) out.push(q.n + " options count");
      const wrong = keys.find(k => k !== q.a);
      __qz.answer(wrong);
      const sol = document.getElementById("qafter").querySelector("[data-sol]");
      if (!sol) { out.push(q.n + " no 'Mostra la spiegazione'"); continue; }
      sol.click();
      const sols = document.getElementById("qafter").querySelector(".sols");
      if (sols.hidden) out.push(q.n + " explanation hidden");
      if (q.e && !sols.textContent.includes(q.e)) out.push(q.n + " missing e");
      const wy = sols.querySelectorAll(".wy");
      if (wy.length !== keys.length) out.push(q.n + " x rows " + wy.length);
      wy.forEach(r => { const k = r.querySelector(".l").textContent; if (!r.textContent.includes(q.x[k])) out.push(q.n + " x " + k); });
      if (!sols.querySelector(".wy.mine")) out.push(q.n + " 'la tua' not marked");
      if (q.ng && !sols.textContent.includes(q.ng[0])) out.push(q.n + " ng label");
      const mpBtn = sols.querySelector("[data-mp]");
      if (!mpBtn || mpBtn.dataset.mp !== q.mp) out.push(q.n + " mappa button");
      const scBtn = sols.querySelector("[data-sc]");
      if (q.sc && !scBtn) out.push(q.n + " scene button missing");
      if (scBtn) {
        scBtn.click();
        if (document.getElementById("scena").hidden) out.push(q.n + " scene not opened");
        else if (__qz.SC.sc.id !== q.sc.id || __qz.SC.i !== q.sc.step) out.push(q.n + ` scene ${__qz.SC.sc.id}#${__qz.SC.i} expected ${q.sc.id}#${q.sc.step}`);
        else if (!document.getElementById("scCap").querySelector(".scnote")) out.push(q.n + " scene note missing");
        __qz.scClose();
      }
    }
    return out;
  });
  expect(problems).toEqual([]);
  // the Mappa button really opens the right card (sample a few)
  for (const n of [1, 77, 150, 300]) {
    await page.evaluate(n => { __qz.start([__qz.BY[n]], { label: "t" }); __qz.answer(Object.keys(__qz.BY[n].o).find(k => k !== __qz.BY[n].a)); document.getElementById("qafter").querySelector("[data-sol]").click(); }, n);
    await page.locator("#qafter [data-mp]").click();
    await page.waitForFunction(() => __qz.mapReady === true);
    const mp = await page.evaluate(n => __qz.BY[n].mp, n);
    await expect(page.frameLocator("#mappa iframe").locator(".phead h2")).toHaveText(await page.evaluate(mp => __qz.MPT[mp], mp));
    await page.locator("#mapBack").click();
  }
  expect(errors).toEqual([]);
});
