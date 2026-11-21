// Course: index, chapter page with inline scenes, chapter quizzes, checkpoints, progress (S.cs) and migration.
const { test, expect } = require("@playwright/test");
const { openSite } = require("./helpers");

test("dati del corso coerenti", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openSite(page);
  const bad = await page.evaluate(() => {
    const out = [];
    if (__qz.CO_CHAPTERS.length !== 19) out.push("chapters " + __qz.CO_CHAPTERS.length);
    const ids = new Set(); __qz.COURSE.forEach(c => { if (ids.has(c.id)) out.push("dup id " + c.id); ids.add(c.id); });
    for (const c of __qz.COURSE.filter(x => x.body)) {
      (c.maps || []).forEach(m => { if (!__qz.MPT[m]) out.push(c.id + " map " + m); });
      (c.scenes || []).forEach(m => { if (!__qz.SCENES[m]) out.push(c.id + " scene " + m); });
      c.body.forEach((b, k) => {
        if (!["h", "p", "def", "ul", "trap", "tip", "warn", "f", "tbl", "scene"].includes(b[0])) out.push(c.id + " block " + b[0]);
        if (b[0] === "scene") {
          if (!__qz.SCENES[b[1]]) { out.push(c.id + " scene " + b[1]); return; }
          const sc = __qz.scResolve(b[1], b[3] || undefined);
          if (!(b[2] >= 0 && b[2] < sc.steps.length)) out.push(c.id + " step " + b[1] + "#" + b[2]);
        }
      });
      if (!__qz.coQuizzes(c).length) out.push(c.id + " no quizzes");
    }
    __qz.COURSE.filter(x => x.ck).forEach(c => c.topics.forEach(t => { if (!__qz.TOPICS[t]) out.push(c.id + " topic " + t); }));
    return out;
  });
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test("indice, capitolo 6, scena dentro la pagina, quiz e avanzamento", async ({ page }) => {
  const errors = await openSite(page);
  await expect(page.locator("#nextUp")).toContainText("0 / 19 capitoli letti");
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  await expect(page.locator("#coBody .co-item:not(.ck)")).toHaveCount(19);
  await expect(page.locator("#coBody .co-item.ck")).toHaveCount(8);
  await expect(page.locator('[data-co="c19"]')).toBeEnabled();
  await page.locator('[data-co="c06"]').click();
  await expect(page.locator("#coBody h1")).toHaveText("Protocolli a finestra");
  // inline scene: the console moves into the chapter, the overlay stays hidden
  const first = page.locator(".c-scene").first();
  await first.locator(".c-scbtn").click();
  await expect(first.locator(".c-schost .console")).toBeVisible();
  await expect(page.locator("#scena")).toBeHidden();
  await expect(page.locator("#scPos")).toHaveText(/^5\//);
  await first.locator("#scNext").click();
  await expect(page.locator("#scPos")).toHaveText(/^6\//);
  // a second scene takes the console
  const second = page.locator(".c-scene").nth(1);
  await second.locator(".c-scbtn").click();
  await expect(second.locator(".c-schost .console")).toBeVisible();
  await expect(first.locator(".c-scbtn")).toBeVisible();
  // horizontal overflow check on the chapter page
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  // Mappa chip opens the card and Back returns to the chapter
  await page.locator('.co-chips [data-mp="arq-gbn"]').click();
  await page.waitForFunction(() => __qz.mapReady === true);
  await page.locator("#mapBack").click();
  await expect(page.locator("#coBody h1")).toHaveText("Protocolli a finestra");
  // mark as read
  await page.locator("#coDone").click();
  await expect(page.locator("#coDone")).toHaveText("✓ Capitolo letto");
  expect(await page.evaluate(() => !!__qz.S.cs.c06)).toBe(true);
  // chapter quiz: only window-protocol quizzes
  await page.locator("#coQuiz").click();
  await expect(page.locator("#quiz")).toBeVisible();
  const ok = await page.evaluate(() => __qz.R.list.every(q => __qz.CO_BY.c06.maps.includes(q.mp) || (q.sc && __qz.CO_BY.c06.scenes.includes(q.sc.id))));
  expect(ok).toBe(true);
  await page.locator("#quit").click();
  await expect(page.locator("#nextUp")).toContainText("1 / 19 capitoli letti");
  expect(errors).toEqual([]);
});

test("checkpoint con i soli argomenti già visti", async ({ page }) => {
  const errors = await openSite(page);
  await page.evaluate(() => __qz.openCorso(null));
  await page.locator('[data-ck="kC"]').click();
  await expect(page.locator("#quiz")).toBeVisible();
  const r = await page.evaluate(() => ({ n: __qz.R.list.length, topics: [...new Set(__qz.R.list.map(q => q.t))] }));
  expect(r.n).toBe(15);
  expect(r.topics.every(t => ["T1", "T2", "T4"].includes(t))).toBe(true);
  await page.locator("#quit").click();
  // final checkpoint is exam-like: timer and no solutions
  await page.evaluate(() => __qz.openCorso(null));
  await page.locator('[data-ck="kZ"]').click();
  await expect(page.locator("#qright .timer")).toContainText("60:00");
  await page.locator("#qchoices .choice").first().click();
  await expect(page.locator("#qafter")).toBeEmpty();
  expect(errors).toEqual([]);
});

test("migrazione: i progressi vecchi senza versione passano alla versione 2 senza perdite", async ({ page }) => {
  const old = { h: { 5: { ok: 1, ko: 0, last: "ok", at: 1700000000000 } }, count: 20, onlyVer: false, keepSim: true, theme: "dark", sessions: [], sv: { 7: { on: true, at: 1 } }, ms: { osi: 1 } };
  const errors = await openSite(page, { state: old, stub: { noRuntime: true } });
  const S = await page.evaluate(() => __qz.S);
  expect(S.ver).toBe(2);
  expect(S.cs).toEqual({});
  expect(await page.evaluate(() => __qz.hist(5))).toEqual({ ok: 1, ko: 0, last: "ok", at: 1700000000000 });
  expect(S.prefs).toMatchObject({ count: 20, onlyVer: false, keepSim: true, theme: "dark" });
  expect(S.sv["7"].on).toBe(true);
  expect(S.ms).toEqual({ osi: 1 });
  expect(errors).toEqual([]);
});

test("avanzamento del corso sincronizzato fra due dispositivi", async ({ page, context }) => {
  const errors = await openSite(page);
  await page.waitForTimeout(300);
  const p2 = await context.newPage();
  await p2.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await p2.goto("/");
  await page.evaluate(() => { __qz.coMark(__qz.CO_BY.c06); });
  await p2.waitForFunction(() => __qz.S.cs && __qz.S.cs.c06 > 0, null, { timeout: 5000 });
  expect(await p2.evaluate(() => __qz.S.ver)).toBe(2);
  expect(errors).toEqual([]);
});

test("ogni capitolo scritto si apre senza errori e senza scorrimento orizzontale", async ({ page }) => {
  const errors = await openSite(page);
  const ids = await page.evaluate(() => __qz.CO_CHAPTERS.filter(c => c.body).map(c => c.id));
  for (const id of ids) {
    await page.evaluate(id => __qz.openCorso(id), id);
    await expect(page.locator("#coBody h1")).toHaveText(await page.evaluate(id => __qz.CO_BY[id].t, id));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), id).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});

test("6.6b: barra di lettura col colore del livello, sezione corrente e indice", async ({ page }, info) => {
  const errors = await openSite(page);
  const pc = info.project.name === "pc";
  await page.evaluate(() => __qz.openCorso(null));
  await expect(page.locator("#coProg")).toBeHidden();
  await expect(page.locator("#coToc")).toBeHidden();
  await page.evaluate(() => __qz.openCorso("c06"));
  await expect(page.locator("#coProg")).toBeVisible();
  await expect(page.locator(".co-eb")).toContainText("L2");
  const n = await page.locator(".co-ch h3[id^=co-s]").count();
  if (pc) {
    await expect(page.locator("#coSecBtn")).toBeHidden();
    await expect(page.locator("#coToc [data-sec]")).toHaveCount(n);
    await page.locator("#coToc [data-sec]").nth(4).click();
  } else {
    await expect(page.locator("#coToc")).toBeHidden();
    await expect(page.locator("#coSecTxt")).toContainText("Inizio");
    await page.locator("#coSecBtn").click();
    await expect(page.locator("#coSecList [data-sec]")).toHaveCount(n);
    await page.locator("#coSecList [data-sec]").nth(4).click();
    await expect(page.locator("#coSecList")).toBeHidden();
  }
  const cur = pc ? page.locator("#coToc [aria-current]") : page.locator("#coSecTxt");
  await expect(cur).toContainText(pc ? "Go-Back-N" : `Sezione 5 di ${n}`);
  expect(await page.evaluate(() => parseFloat(document.getElementById("coFill").style.width))).toBeGreaterThan(20);
  // leaving the chapter hides the index
  await page.locator("#tabHome").click();
  await expect(page.locator("#coToc")).toBeHidden();
  expect(errors).toEqual([]);
});

test("6.6b: su PC largo la scena aperta resta accanto al testo mentre si legge", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "wide screen only");
  const errors = await openSite(page);
  await page.evaluate(() => __qz.openCorso("c06"));
  await page.locator(".c-scbtn").first().click();
  const host = page.locator(".c-scene.on .c-schost");
  await expect(host.locator(".console")).toBeVisible();
  expect(await host.evaluate(el => getComputedStyle(el).position)).toBe("fixed");
  await page.evaluate(() => window.scrollBy(0, 2500));
  const box = await host.boundingBox(), art = await page.locator(".co-ch").boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x).toBeGreaterThanOrEqual(art.x + art.width); // beside the text, not over it
  await expect(page.locator(".c-scene.on .c-scbtn")).toBeVisible();
  expect(errors).toEqual([]);
});

test("Prova subito: riquadro a fine sezione, 3 quiz al massimo, poi Torna al capitolo", async ({ page }) => {
  const errors = await openSite(page);
  await page.evaluate(() => __qz.openCorso("c06"));
  const boxes = page.locator("#coBody .co-try");
  expect(await boxes.count()).toBeGreaterThan(0);
  // every box closes a section: the next heading (if any) comes after it, and it names that section
  const ok = await boxes.evaluateAll(bs => bs.every(b => {
    let h = b.previousElementSibling; while (h && h.tagName !== "H3") h = h.previousElementSibling;
    return !!h && b.textContent.includes(h.textContent);
  }));
  expect(ok).toBe(true);
  const btn = boxes.first().locator("[data-try]");
  const sec = await btn.getAttribute("data-try");
  await btn.click();
  await expect(page.locator("#quiz")).toBeVisible();
  const n = await page.evaluate(() => __qz.R.list.length);
  expect(n).toBeGreaterThanOrEqual(1);
  expect(n).toBeLessThanOrEqual(3);
  expect(await page.evaluate(() => __qz.R.opt.label)).toMatch(/^Prova subito · /);
  for (let i = 0; i < n; i++) {
    await page.locator("#qchoices .choice").first().click();
    await page.locator("#next").click();
  }
  await expect(page.locator("#results")).toBeVisible();
  await expect(page.locator("#toChapter")).toBeVisible();
  await page.locator("#toChapter").click();
  await expect(page.locator("#corso")).toBeVisible();
  await expect(page).toHaveURL(/#corso\/c06$/);
  // back at the section's box, so the next section follows
  const top = await page.locator(`#coBody [data-try="${sec}"]`).evaluate(el => el.closest(".co-try").getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(0);
  expect(top).toBeLessThan(300);
  // an ordinary quiz has no "Torna al capitolo"
  await page.evaluate(() => __qz.start(__qz.QUIZ.slice(0, 1), { label: "t" }));
  await page.locator("#qchoices .choice").first().click();
  await page.locator("#next").click();
  await expect(page.locator("#toChapter")).toBeHidden();
  expect(errors).toEqual([]);
});

// Fisica 2 course (sub-phase 5.1): chapter f03 written in LaTeX, converted to MathML at build time.
test("Fisica 2 f03 opens, formulas render, no overflow on phone", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  // only the parts the subject has (Fisica 2 has one)
  await expect(page.locator("#coBody .co-part")).toHaveCount(1);
  await expect(page.locator("#coBody")).not.toContainText("undefined");
  await page.locator('[data-co="f03"]').click();
  await expect(page.locator("#coBody h1")).toHaveText("Elettrostatica");
  await expect(page.locator("#coBody .co-eb")).toContainText("Capitolo 3");
  // ten tagged sections plus the untagged «Riepilogo»
  await expect(page.locator('#coBody h3[id^="co-s"]')).toHaveCount(11);
  await expect(page.locator("#coBody .co-ch math").first()).toBeVisible();
  expect(await page.locator("#coBody .co-ch math").count()).toBeGreaterThan(20);
  await expect(page.locator("#coBody .co-ch")).not.toContainText("$");
  await expect(page.locator("#coBody .co-ch")).not.toContainText("\\frac");
  // every tagged section closes with «Da ricordare»; the recap is a summary itself and has none
  await expect(page.locator("#coBody .co-box.tip")).toHaveCount(10);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  // section tags point at their headings
  const sec = await page.evaluate(() => { const c = __qz.CO_BY.f03; return c.maps.map(m => [m, c.body[c.sec[m]][0]]); });
  expect(sec.map(s => s[0])).toEqual(["f03-maxwell", "f03-coulomb", "f03-gauss", "f03-gauss-app", "f03-potenziale", "f03-poisson", "f03-conduttori", "f03-capacita", "f03-energia", "f03-dipolo"]);
  expect(sec.every(s => s[1] === "h")).toBe(true);
  expect(errors).toEqual([]);
});

// Fisica 2 f04 (sub-phase 5.2): chapter written section by section; tags grow with each task.
test("Fisica 2 f04 opens, formulas render, no overflow on phone", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  await page.locator('[data-co="f04"]').click();
  await expect(page.locator("#coBody h1")).toHaveText("Corrente e magnetostatica");
  await expect(page.locator("#coBody .co-eb")).toContainText("Capitolo 4");
  await expect(page.locator("#coBody .co-ch math").first()).toBeVisible();
  expect(await page.locator("#coBody .co-ch math").count()).toBeGreaterThan(0);
  await expect(page.locator("#coBody .co-ch")).not.toContainText("$");
  await expect(page.locator("#coBody .co-ch")).not.toContainText("\\frac");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  // section tags point at their headings
  const sec = await page.evaluate(() => { const c = __qz.CO_BY.f04; return c.maps.map(m => [m, c.body[c.sec[m]][0]]); });
  expect(sec.map(s => s[0])).toEqual(["f04-corrente", "f04-drude", "f04-ohm", "f04-maxwell", "f04-relativita", "f04-moto", "f04-forza", "f04-spira", "f04-ampere", "f04-biot", "f04-fili", "f04-campi", "f04-potvett"]);
  expect(sec.every(s => s[1] === "h")).toBe(true);
  // thirteen tagged sections plus the untagged «Riepilogo», which is last
  await expect(page.locator('#coBody h3[id^="co-s"]')).toHaveCount(14);
  await expect(page.locator('#coBody h3[id^="co-s"]').last()).toHaveText("Riepilogo");
  // every tagged section closes with «Da ricordare»; the recap is a summary itself and has none
  await expect(page.locator("#coBody .co-box.tip")).toHaveCount(sec.length);
  expect(errors).toEqual([]);
});

// Magnetic bottle (Deck 4.1 doubt 6): |v| is constant, only the motion along the axis slows and reverses.
test("f04 text never says «rallenta» for the bottle", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  const r = await page.evaluate(() => {
    const c = __qz.CO_BY.f04;
    // text of a block, MathML tags dropped (formulas are converted at build time)
    const flat = b => b.slice(1).flat(2).filter(x => typeof x === "string").join(" ").replace(/<[^>]+>/g, "");
    const start = c.sec["f04-moto"];
    let end = c.body.findIndex((b, k) => k > start && b[0] === "h");
    if (end < 0) end = c.body.length;
    const moto = c.body.slice(start, end).map(flat).join(" ");
    // every sentence of the chapter that says «rallent…» must say it of the motion along the axis
    const bad = c.body.map(flat).join(" ").split(/(?<=[.;:!?])\s+/)
      .filter(t => /rallent/i.test(t) && !/lungo (z|l'asse)/i.test(t));
    return { moto, bad };
  });
  // the bottle is in §6 and the text says why |v| does not change
  expect(r.moto).toMatch(/bottiglia magnetica/i);
  expect(r.moto).toMatch(/specchio magnetico/i);
  expect(r.moto).toMatch(/non (fa|compie) lavoro/i);
  expect(r.bad).toEqual([]);
  expect(errors).toEqual([]);
});

// Fisica 2 f05 (sub-phase 5.3): chapter written section by section; tags grow with each task.
test("Fisica 2 f05 opens, formulas render, no overflow on phone", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  await page.locator('[data-co="f05"]').click();
  await expect(page.locator("#coBody h1")).toHaveText("Elettrodinamica");
  await expect(page.locator("#coBody .co-eb")).toContainText("Capitolo 5");
  await expect(page.locator("#coBody .co-ch math").first()).toBeVisible();
  expect(await page.locator("#coBody .co-ch math").count()).toBeGreaterThan(0);
  await expect(page.locator("#coBody .co-ch")).not.toContainText("$");
  await expect(page.locator("#coBody .co-ch")).not.toContainText("\\frac");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  // section tags point at their headings
  const sec = await page.evaluate(() => { const c = __qz.CO_BY.f05; return c.maps.map(m => [m, c.body[c.sec[m]][0]]); });
  expect(sec.map(s => s[0])).toEqual(["f05-statdin", "f05-faraday", "f05-lenz", "f05-origine", "f05-alternatore", "f05-induttanza", "f05-energia", "f05-spostamento", "f05-potenziali", "f05-onde"]);
  expect(sec.every(s => s[1] === "h")).toBe(true);
  // ten tagged sections plus the untagged «Riepilogo», which is last
  await expect(page.locator('#coBody h3[id^="co-s"]')).toHaveCount(11);
  await expect(page.locator('#coBody h3[id^="co-s"]').last()).toHaveText("Riepilogo");
  // every tagged section closes with «Da ricordare»; the recap is a summary itself and has none
  await expect(page.locator("#coBody .co-box.tip")).toHaveCount(sec.length);
  expect(errors).toEqual([]);
});

// Fisica 2 f06 (sub-phase 5.4): chapter written section by section; tags grow with each task.
test("Fisica 2 f06 opens, formulas render, no overflow on phone", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  await page.locator('[data-co="f06"]').click();
  await expect(page.locator("#coBody h1")).toHaveText("Onde elettromagnetiche");
  await expect(page.locator("#coBody .co-eb")).toContainText("Capitolo 6");
  await expect(page.locator("#coBody .co-ch math").first()).toBeVisible();
  expect(await page.locator("#coBody .co-ch math").count()).toBeGreaterThan(0);
  await expect(page.locator("#coBody .co-ch")).not.toContainText("$");
  await expect(page.locator("#coBody .co-ch")).not.toContainText("\\frac");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  // section tags point at their headings
  const sec = await page.evaluate(() => { const c = __qz.CO_BY.f06; return c.maps.map(m => [m, c.body[c.sec[m]][0]]); });
  expect(sec.map(s => s[0])).toEqual(["f06-maxwell", "f06-piano", "f06-piane", "f06-eb", "f06-armoniche", "f06-polarizzazione", "f06-poynting",
    "f06-circuiti", "f06-pressione", "f06-sferiche"]);
  expect(sec.every(s => s[1] === "h")).toBe(true);
  // one heading per tagged section, plus at most the untagged «Riepilogo» as the last one
  const hs = await page.locator('#coBody h3[id^="co-s"]').allTextContents();
  expect(hs.slice(sec.length)).toEqual(hs.length > sec.length ? ["Riepilogo"] : []);
  expect(hs.length).toBe(11);
  // every tagged section closes with «Da ricordare»; the recap has none
  await expect(page.locator("#coBody .co-box.tip")).toHaveCount(sec.length);
  expect(errors).toEqual([]);
});

// Fisica 2 f01 (sub-phase 5.5): the opening chapter, nine tagged sections and no «Riepilogo».
test("Fisica 2 f01 opens, formulas render, no overflow on phone", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  await page.locator('[data-co="f01"]').click();
  await expect(page.locator("#coBody h1")).toHaveText("Introduzione: forze, campi, flusso e circuitazione");
  await expect(page.locator("#coBody .co-eb")).toContainText("Capitolo 1");
  await expect(page.locator("#coBody .co-ch math").first()).toBeVisible();
  expect(await page.locator("#coBody .co-ch math").count()).toBeGreaterThan(0);
  await expect(page.locator("#coBody .co-ch")).not.toContainText("$");
  await expect(page.locator("#coBody .co-ch")).not.toContainText("\\frac");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  // section tags point at their headings
  const sec = await page.evaluate(() => { const c = __qz.CO_BY.f01; return c.maps.map(m => [m, c.body[c.sec[m]][0]]); });
  expect(sec.map(s => s[0])).toEqual(["f01-forze", "f01-elettrica", "f01-confronto", "f01-lorentz", "f01-campi",
    "f01-flusso", "f01-circuitazione", "f01-leggi", "f01-fatti"]);
  expect(sec.every(s => s[1] === "h")).toBe(true);
  // nine headings, no «Riepilogo» (§8 holds the recap table)
  await expect(page.locator('#coBody h3[id^="co-s"]')).toHaveCount(9);
  // every section closes with «Da ricordare»
  await expect(page.locator("#coBody .co-box.tip")).toHaveCount(9);
  expect(errors).toEqual([]);
});

// Fisica 2 f02 (sub-phase 5.5): vector calculus, nine tagged sections and no «Riepilogo» (§9 holds the recap table).
test("Fisica 2 f02 opens, formulas render, no overflow on phone", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  await page.locator('[data-co="f02"]').click();
  await expect(page.locator("#coBody h1")).toHaveText("Richiami di calcolo vettoriale");
  await expect(page.locator("#coBody .co-eb")).toContainText("Capitolo 2");
  await expect(page.locator("#coBody .co-ch math").first()).toBeVisible();
  expect(await page.locator("#coBody .co-ch math").count()).toBeGreaterThan(0);
  await expect(page.locator("#coBody .co-ch")).not.toContainText("$");
  await expect(page.locator("#coBody .co-ch")).not.toContainText("\\frac");
  // long formulas (determinant, curl components, Helmholtz) scroll inside their box, never the page
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  // section tags point at their headings
  const sec = await page.evaluate(() => { const c = __qz.CO_BY.f02; return c.maps.map(m => [m, c.body[c.sec[m]][0]]); });
  expect(sec.map(s => s[0])).toEqual(["f02-vettori", "f02-componenti", "f02-nabla", "f02-macro-micro", "f02-integrali",
    "f02-divergenza", "f02-stokes", "f02-conservativi", "f02-helmholtz"]);
  expect(sec.every(s => s[1] === "h")).toBe(true);
  // nine headings, no «Riepilogo» (§9 holds the recap table)
  await expect(page.locator('#coBody h3[id^="co-s"]')).toHaveCount(9);
  // every section closes with «Da ricordare»
  await expect(page.locator("#coBody .co-box.tip")).toHaveCount(9);
  expect(errors).toEqual([]);
});

// Fisica 2 «Oggi» with fresh progress suggests the first chapter, now f01, and opens it.
test("Fisica 2 Oggi suggests chapter 1 (f01) with fresh progress", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  await expect(page.locator("#nextUp")).toContainText("Capitolo 1 · Introduzione: forze, campi, flusso e circuitazione");
  await expect(page.locator("#nextUp")).toContainText(/0 \/ \d+ capitoli letti/);
  await page.locator("#nextUp").click();
  await expect(page.locator("#corso")).toBeVisible();
  await expect(page.locator("#coBody h1")).toHaveText("Introduzione: forze, campi, flusso e circuitazione");
  expect(errors).toEqual([]);
});

// Felici: the charge depends only on the flux change and R, never on how fast the flux changes.
test("f05 Felici text has no speed dependence", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  const txt = await page.evaluate(() => {
    const c = __qz.CO_BY.f05, i = c.sec["f05-alternatore"];
    let j = i + 1; while (j < c.body.length && c.body[j][0] !== "h") j++;
    return JSON.stringify(c.body.slice(i, j));
  });
  expect(txt).toMatch(/legge di Felici/);
  expect(txt).toMatch(/non dipende da come varia/);
  expect(txt).toMatch(/9\.6/);  // Palmieri example, slide p. 77 (math is pre-rendered)
  // no «faster» next to «carica» (either order, within one sentence-sized window)
  expect(txt).not.toMatch(/carica[^.]{0,80}(più|piu) (veloce|rapid)/i);
  expect(txt).not.toMatch(/(più|piu) (veloce|rapid)[^.]{0,80}carica/i);
  expect(errors).toEqual([]);
});

// Fisica 2 checkpoint after f02: a run of the verified F1/F2 quizzes available today, no Reti wording.
test("Fisica 2 checkpoint kF02 runs the available F1/F2 quizzes", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  // listed right after the chapter
  const ids = await page.locator("#coBody .co-item").evaluateAll(els => els.map(e => e.dataset.co || e.dataset.ck));
  expect(ids).toEqual(["f01", "f02", "kF02", "f03", "kF03", "f04", "kF04", "f05", "kF05", "f06", "kF06"]);
  const ck = page.locator('[data-ck="kF02"]');
  await expect(ck).toContainText("Verifica: campi e calcolo vettoriale");
  await expect(ck).toContainText("10 quiz sugli argomenti visti fin qui");
  // the pool changes as quizzes are verified: read it from the app, never hard-code it
  const avail = await page.evaluate(() => __qz.pool(q => ["F1", "F2"].includes(q.t)).length);
  expect(avail).toBeGreaterThan(0);
  await ck.click();
  await expect(page.locator("#quiz")).toBeVisible();
  const r = await page.evaluate(() => ({ n: __qz.R.list.length, topics: [...new Set(__qz.R.list.map(q => q.t))] }));
  expect(r.n).toBe(Math.min(10, avail));
  expect(r.topics.every(t => ["F1", "F2"].includes(t))).toBe(true);
  expect(await page.locator("body").innerText()).not.toMatch(/Reti|SIM1|SIM2/);
  expect(errors).toEqual([]);
});

// Fisica 2 checkpoint after f03: a run of the verified F3/F4 quizzes available today, no Reti wording.
test("Fisica 2 checkpoint kF03 runs the available F3/F4 quizzes", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  // listed right after the chapter
  const ids = await page.locator("#coBody .co-item").evaluateAll(els => els.map(e => e.dataset.co || e.dataset.ck));
  expect(ids).toEqual(["f01", "f02", "kF02", "f03", "kF03", "f04", "kF04", "f05", "kF05", "f06", "kF06"]);
  const ck = page.locator('[data-ck="kF03"]');
  await expect(ck).toContainText("Verifica: elettrostatica");
  await expect(ck).toContainText("10 quiz sugli argomenti visti fin qui");
  // the pool changes as quizzes are verified: read it from the app, never hard-code it
  const avail = await page.evaluate(() => __qz.pool(q => ["F3", "F4"].includes(q.t)).length);
  expect(avail).toBeGreaterThan(0);
  await ck.click();
  await expect(page.locator("#quiz")).toBeVisible();
  const r = await page.evaluate(() => ({ n: __qz.R.list.length, topics: [...new Set(__qz.R.list.map(q => q.t))] }));
  expect(r.n).toBe(Math.min(10, avail));
  expect(r.topics.every(t => ["F3", "F4"].includes(t))).toBe(true);
  expect(await page.locator("body").innerText()).not.toMatch(/Reti|SIM1|SIM2/);
  expect(errors).toEqual([]);
});

// Fisica 2 checkpoint after f04: a run of the verified F5/F6 quizzes available today, no Reti wording.
test("Fisica 2 checkpoint kF04 runs the available F5/F6 quizzes", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  // listed right after the chapter
  const ids = await page.locator("#coBody .co-item").evaluateAll(els => els.map(e => e.dataset.co || e.dataset.ck));
  expect(ids).toEqual(["f01", "f02", "kF02", "f03", "kF03", "f04", "kF04", "f05", "kF05", "f06", "kF06"]);
  const ck = page.locator('[data-ck="kF04"]');
  await expect(ck).toContainText("Verifica: corrente e magnetostatica");
  await expect(ck).toContainText("10 quiz sugli argomenti visti fin qui");
  // the pool changes as quizzes are verified: read it from the app, never hard-code it
  const avail = await page.evaluate(() => __qz.pool(q => ["F5", "F6"].includes(q.t)).length);
  expect(avail).toBeGreaterThan(0);
  await ck.click();
  await expect(page.locator("#quiz")).toBeVisible();
  const r = await page.evaluate(() => ({ n: __qz.R.list.length, topics: [...new Set(__qz.R.list.map(q => q.t))] }));
  expect(r.n).toBe(Math.min(10, avail));
  expect(r.topics.every(t => ["F5", "F6"].includes(t))).toBe(true);
  expect(await page.locator("body").innerText()).not.toMatch(/Reti|SIM1|SIM2/);
  expect(errors).toEqual([]);
});

// Fisica 2 checkpoint after f05: a run of the verified F7/F8 quizzes available today, no Reti wording.
test("Fisica 2 checkpoint kF05 runs the available F7/F8 quizzes", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  // listed right after the chapter
  const ids = await page.locator("#coBody .co-item").evaluateAll(els => els.map(e => e.dataset.co || e.dataset.ck));
  expect(ids).toEqual(["f01", "f02", "kF02", "f03", "kF03", "f04", "kF04", "f05", "kF05", "f06", "kF06"]);
  const ck = page.locator('[data-ck="kF05"]');
  await expect(ck).toContainText("Verifica: elettrodinamica");
  await expect(ck).toContainText("10 quiz sugli argomenti visti fin qui");
  // the pool changes as quizzes are verified: read it from the app, never hard-code it
  const avail = await page.evaluate(() => __qz.pool(q => ["F7", "F8"].includes(q.t)).length);
  expect(avail).toBeGreaterThan(0);
  await ck.click();
  await expect(page.locator("#quiz")).toBeVisible();
  const r = await page.evaluate(() => ({ n: __qz.R.list.length, topics: [...new Set(__qz.R.list.map(q => q.t))] }));
  expect(r.n).toBe(Math.min(10, avail));
  expect(r.topics.every(t => ["F7", "F8"].includes(t))).toBe(true);
  expect(await page.locator("body").innerText()).not.toMatch(/Reti|SIM1|SIM2/);
  expect(errors).toEqual([]);
});

// Fisica 2 checkpoint after f06: a run of the verified F9 quizzes available today, no Reti wording.
test("Fisica 2 checkpoint kF06 runs the available F9 quizzes", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  // listed right after the chapter
  const ids = await page.locator("#coBody .co-item").evaluateAll(els => els.map(e => e.dataset.co || e.dataset.ck));
  expect(ids).toEqual(["f01", "f02", "kF02", "f03", "kF03", "f04", "kF04", "f05", "kF05", "f06", "kF06"]);
  const ck = page.locator('[data-ck="kF06"]');
  await expect(ck).toContainText("Verifica: onde elettromagnetiche");
  await expect(ck).toContainText("10 quiz sugli argomenti visti fin qui");
  // the pool changes as quizzes are verified: read it from the app, never hard-code it
  const avail = await page.evaluate(() => __qz.pool(q => ["F9"].includes(q.t)).length);
  expect(avail).toBeGreaterThan(0);
  await ck.click();
  await expect(page.locator("#quiz")).toBeVisible();
  const r = await page.evaluate(() => ({ n: __qz.R.list.length, topics: [...new Set(__qz.R.list.map(q => q.t))] }));
  expect(r.n).toBe(Math.min(10, avail));
  expect(r.topics.every(t => ["F9"].includes(t))).toBe(true);
  expect(await page.locator("body").innerText()).not.toMatch(/Reti|SIM1|SIM2/);
  expect(errors).toEqual([]);
});
