// Every scene: every variant, every step, the three views and every sniffer. SCLINK targets are valid.
const { test, expect } = require("@playwright/test");
const { openSite, toQuiz } = require("./helpers");

// Known data defects tracked in BUGS.md. Remove an entry when its bug is fixed.
const KNOWN_HL = new Set([]); // no known exceptions

test("ogni scena, in tutti i passi, viste e varianti", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check, one viewport is enough");
  const errors = await openSite(page);
  const res = await page.evaluate(() => {
    const out = [], combos = sc => {
      const vars = __qz.SCENES[sc].vars || []; let list = [{}];
      for (const [k, , opts] of vars) list = list.flatMap(o => opts.map(([v]) => Object.assign({}, o, { [k]: v })));
      return list;
    };
    let steps = 0;
    for (const id of Object.keys(__qz.SCENES)) for (const opt of combos(id)) {
      try {
        __qz.openScene(id, 0, { opt, step: -1, hl: [], note: "" });
        const sc = __qz.SC.sc;
        if (!sc.steps.length) out.push(id + " no steps");
        for (const v of ["rete", "seq", "pf"]) {
          __qz.scTab(v);
          for (let i = 0; i < sc.steps.length; i++) {
            __qz.scGo(i, true); steps++;
            if (document.getElementById("scPos").textContent !== `${i + 1}/${sc.steps.length}`) out.push(`${id} ${JSON.stringify(opt)} ${v} #${i} pos`);
            if (!document.getElementById("scCap").querySelector("h3").textContent.trim()) out.push(`${id} #${i} no title`);
          }
          if (v === "pf") for (const sn of sc.sniff) { __qz.SC.sniff = sn.id; __qz.scRenderPF(); }
        }
      } catch (e) { out.push(`${id} ${JSON.stringify(opt)}: ${e.message}`); }
      __qz.scClose();
    }
    return { out, steps };
  });
  expect(res.out).toEqual([]);
  expect(res.steps).toBeGreaterThan(100);
  expect(errors).toEqual([]);
});

test("ogni voce di SCLINK apre il passo giusto e i campi evidenziati esistono", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check, one viewport is enough");
  const errors = await openSite(page);
  const out = await page.evaluate(() => {
    const bad = [];
    for (const [n, l] of Object.entries(__qz.SCLINK)) {
      if (!__qz.BY[n]) { bad.push(n + " quiz missing"); continue; }
      if (!__qz.SCENES[l.id]) { bad.push(n + " scene missing " + l.id); continue; }
      __qz.openScene(l.id, l.step, l);
      if (__qz.SC.i !== l.step) { bad.push(n + " step " + l.step + " out of range"); continue; }
      if (!document.getElementById("scCap").querySelector(".scnote")) bad.push(n + " note not shown");
      const st = __qz.SC.sc.steps[l.step], keys = new Set(["strip", "tb"]);
      st.pkt.forEach(p => { keys.add(p.k); p.f.forEach(f => keys.add(p.k + "." + f[0])); });
      for (const h of l.hl || []) if (!keys.has(h)) bad.push(n + " hl " + h);
      if ((l.hl || []).length && !document.querySelector("#scStrip .hl, #scDet .hl")) bad.push(n + " nothing highlighted");
      __qz.scClose();
    }
    const todo = Object.values(__qz.SCTODO).flatMap(o => Object.values(o).flat());
    __qz.QUIZ.filter(q => !q.dup && !q.sc && !todo.includes(q.n)).forEach(q => bad.push(q.n + " neither SCLINK nor SCTODO"));
    return bad;
  });
  expect(out.filter(x => !KNOWN_HL.has(x.split(" ")[0]))).toEqual([]);
  expect(errors).toEqual([]);
});

test("controlli della scena: frecce, play, chiudi", async ({ page }) => {
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator('#scList [data-open="arq"]').click();
  await expect(page.locator("#scena")).toBeVisible();
  await expect(page.locator("#scPos")).toHaveText(/^1\//);
  await page.locator("#scNext").click();
  await expect(page.locator("#scPos")).toHaveText(/^2\//);
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#scPos")).toHaveText(/^1\//);
  await page.locator("#scPlay").click();
  await expect(page.locator("#scPlay")).toContainText("Pausa");
  await page.locator("#scBack").click();
  await expect(page.locator("#scena")).toBeHidden();
  await expect(page.locator("#scPlay")).toContainText("Play");
  expect(errors).toEqual([]);
});
