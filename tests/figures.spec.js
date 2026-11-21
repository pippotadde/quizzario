// Fisica 2 figures (src/ui/figures): every figure in every step and variant, theme colours, and the engine's
// behaviour (steps, ← →, sliders, #scena/<id>, Back, docking in a chapter, link from a quiz) on a test figure.
const { test, expect } = require("@playwright/test");
const { openSite } = require("./helpers");

async function openFisica2(page, opts) {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  return openSite(page, opts);
}

// Black written in the markup (fill/stroke attribute or style): the console is dark, black would vanish.
const BLACK = /(fill|stroke|color)\s*[:=]\s*["']?\s*(#000\b|#000000\b|black\b|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\))/i;

test("every figure, every step and variant, theme colours", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check, one viewport is enough");
  const errors = await openFisica2(page);
  const n = await page.evaluate(() => Object.keys(__qz.FIGURES).length);
  test.skip(n === 0, "no figure yet (Task 4 adds them)");
  const res = await page.evaluate(src => {
    const BLACK = new RegExp(src, "i"), out = [], combos = id => {
      const vars = __qz.FIGURES[id].vars || []; let list = [{}];
      for (const [k, , opts] of vars) list = list.flatMap(o => opts.map(([v]) => Object.assign({}, o, { [k]: v })));
      return list;
    };
    let steps = 0;
    for (const id of Object.keys(__qz.FIGURES)) for (const opt of combos(id)) {
      const tag = `${id} ${JSON.stringify(opt)}`;
      try {
        __qz.openFigure(id, 0, { opt, step: -1, hl: [], note: "" });
        const fg = __qz.FG.fg;
        if (!fg.steps.length) out.push(tag + " no steps");
        if (!document.getElementById("figTitle").textContent.trim()) out.push(tag + " no title");
        for (let i = 0; i < fg.steps.length; i++) {
          __qz.figGo(i); steps++;
          const check = what => {
            const svg = document.querySelector("#figSvg svg");
            if (!svg || !svg.childElementCount) out.push(`${tag} #${i} ${what} empty svg`);
            else if (BLACK.test(svg.outerHTML)) out.push(`${tag} #${i} ${what} black in the svg`);
          };
          if (document.getElementById("figPos").textContent !== `${i + 1}/${fg.steps.length}`) out.push(`${tag} #${i} pos`);
          if (!document.querySelector("#figCap h3").textContent.trim()) out.push(`${tag} #${i} no step title`);
          check("default");
          // every slider at both ends
          for (const inp of document.querySelectorAll("#figCtl input[type=range]")) for (const v of [inp.min, inp.max]) {
            inp.value = v; inp.dispatchEvent(new Event("input", { bubbles: true }));
            check(`${inp.dataset.k}=${v}`);
          }
        }
      } catch (e) { out.push(`${tag}: ${e.message}`); }
      __qz.figClose();
    }
    return { out, steps };
  }, BLACK.source);
  expect(res.out).toEqual([]);
  expect(res.steps).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test("figure: theme colours", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "dark theme on the phone");
  const errors = await openFisica2(page, { colorScheme: "dark" });
  const n = await page.evaluate(() => Object.keys(__qz.FIGURES).length);
  test.skip(n === 0, "no figure yet (Task 4 adds them)");
  const bad = await page.evaluate(() => {
    const out = [], BLACK = "rgb(0, 0, 0)";
    for (const id of Object.keys(__qz.FIGURES)) {
      __qz.openFigure(id, 0);
      for (let i = 0; i < __qz.FG.fg.steps.length; i++) {
        __qz.figGo(i);
        for (const el of document.querySelectorAll("#figSvg svg *")) {
          const cs = getComputedStyle(el), tag = el.tagName.toLowerCase();
          if (["text", "tspan", "circle", "rect", "path", "polygon", "ellipse"].includes(tag) && cs.fill === BLACK) out.push(`${id} #${i} ${tag} fill black`);
          if (cs.stroke === BLACK) out.push(`${id} #${i} ${tag} stroke black`);
        }
      }
      __qz.figClose();
    }
    return out;
  });
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

/** A three-step test figure registered at runtime (the registry is empty until Task 4). */
async function addTestFigure(page) {
  await page.evaluate(() => {
    __qz.FIGURES.tfig = {
      id: "tfig", title: "Figura di prova", sub: "test", steps: [
        { title: "Primo passo", text: "Una carica **positiva**.", draw: () => `<circle class="ph-pos" cx="180" cy="155" r="20" fill="currentColor"/>` },
        { title: "Secondo passo", text: "Raggio variabile.", ctl: [["r", "raggio", 10, 100, 10, 40]], draw: v => `<circle class="ph-neg" cx="180" cy="155" r="${v.r}" fill="currentColor"/>` },
        { title: "Terzo passo", text: "Fine.", draw: () => `<text class="ph-ink" x="20" y="30" fill="currentColor">E = 0</text>` },
      ],
    };
  });
}

test("figure engine: steps, keys, slider, hash and Back", async ({ page }) => {
  const errors = await openFisica2(page);
  await addTestFigure(page);
  await page.evaluate(() => __qz.openFigure("tfig", 0));
  await expect(page.locator("#figura")).toBeVisible();
  await expect(page.locator("#figTitle")).toHaveText("Figura di prova");
  await expect(page.locator("#figPos")).toHaveText("1/3");
  await expect(page.locator("#figPrev")).toBeDisabled();
  await expect(page.locator("#figSvg svg circle")).toHaveCount(1);
  await expect(page.locator("#figCtl")).toBeHidden();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("#scena/tfig");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#figPos")).toHaveText("2/3");
  await expect(page.locator("#figCtl")).toBeVisible();
  await expect(page.locator("#figSvg circle")).toHaveAttribute("r", "40");
  await page.locator('#figCtl input[data-k="r"]').fill("80");
  await expect(page.locator("#figSvg circle")).toHaveAttribute("r", "80");
  await expect(page.locator('#figCtl output[data-o="r"]')).toHaveText("80");
  await page.locator("#figNext").click();
  await expect(page.locator("#figPos")).toHaveText("3/3");
  await expect(page.locator("#figNext")).toBeDisabled();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#figPos")).toHaveText("2/3");
  await expect(page.locator("#figSvg circle")).toHaveAttribute("r", "80"); // the slider keeps its value
  // browser Back closes the figure, like a Reti scene
  await page.goBack();
  await expect(page.locator("#figura")).toBeHidden();
  await expect(page.locator("#home")).toBeVisible();
  // the «Indietro» button too
  await page.evaluate(() => __qz.openFigure("tfig", 2));
  await expect(page.locator("#figPos")).toHaveText("3/3");
  await page.locator("#figBack").click();
  await expect(page.locator("#figura")).toBeHidden();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("");
  expect(errors).toEqual([]);
});

test("figure engine: from a quiz, the step of the question with its note", async ({ page }) => {
  const errors = await openFisica2(page);
  await addTestFigure(page);
  await page.evaluate(() => {
    const q = __qz.QUIZ.find(x => !x.dup);
    q.sc = { id: "tfig", step: 1, hl: [], note: "Il raggio conta." };
    __qz.start([q], { label: "Prova" });
    __qz.answer(q.a);
  });
  await page.locator("#quiz [data-sol]").first().click();
  const deeper = page.locator('#quiz .deeper[data-sc]');
  await expect(deeper).toContainText("Spiegazione avanzata · Figura di prova, passo 2");
  await deeper.click();
  await expect(page.locator("#figura")).toBeVisible();
  await expect(page.locator("#figPos")).toHaveText("2/3");
  await expect(page.locator("#figCap .scnote")).toContainText("Il raggio conta.");
  // keys move the figure, not the quiz behind it
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#figPos")).toHaveText("3/3");
  await page.keyboard.press("Escape");
  await expect(page.locator("#figura")).toBeHidden();
  await expect(page.locator("#quiz")).toBeVisible();
  expect(errors).toEqual([]);
});

test("figure engine: docked in a chapter, then back home", async ({ page }) => {
  // Reti has chapters: a scene block with a figure id goes through the same dispatcher
  const errors = await openSite(page);
  await addTestFigure(page);
  await page.evaluate(() => { __qz.CO_BY.c01.body.push(["h", "Prova"], ["scene", "tfig", 1, null, "didascalia"]); __qz.openCorso("c01"); });
  const block = page.locator(".c-scene").last();
  await expect(block.locator(".c-scbtn")).toContainText("Figura · Figura di prova, passo 2");
  await block.locator(".c-scbtn").click();
  await expect(page.locator(".c-scene.on .figin")).toBeVisible();
  await expect(page.locator("#figura")).toBeHidden();
  await expect(page.locator("#figPos")).toHaveText("2/3");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#figPos")).toHaveText("3/3");
  await page.evaluate(() => __qz.openCorso(null));
  await expect(page.locator("#figura .scbody > .figin")).toHaveCount(1);
  await expect(page.locator(".c-scene.on")).toHaveCount(0);
  expect(errors).toEqual([]);
});

// Tasks 4 and 5: the ten figures of chapter f03, and the f03 scene blocks that open them.
const F03A = ["f03Maxwell", "f03Coulomb", "f03Gauss", "f03GaussSym", "f03Potenziale"];
const F03B = ["f03Linee", "f03Equilibrio", "f03Conduttore", "f03Condensatore", "f03Dipolo"];
const F03 = [...F03A, ...F03B];
// Section (0-based heading index) where each figure's chapter block belongs.
const F03_SEC = { f03Maxwell: 0, f03Coulomb: 1, f03Gauss: 2, f03GaussSym: 3, f03Equilibrio: 3, f03Potenziale: 4, f03Linee: 5, f03Conduttore: 6, f03Condensatore: 7, f03Dipolo: 9 };

/** Number of steps of every variant of each figure ("missing" when the id is not registered). */
const stepCounts = (page, ids) => page.evaluate(ids => ids.map(id => {
  const f = __qz.FIGURES[id];
  if (!f) return [id, "missing"];
  const vars = f.vars || []; let list = [{}];
  for (const [k, , opts] of vars) list = list.flatMap(o => opts.map(([v]) => Object.assign({}, o, { [k]: v })));
  return [id, list.map(opt => { __qz.openFigure(id, 0, { opt, step: -1, hl: [], note: "" }); const n = __qz.FG.fg.steps.length; __qz.figClose(); return n; })];
}), ids);

test("f03 figures 1-5 exist", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  const res = await stepCounts(page, F03A);
  for (const [id, ns] of res) {
    expect(ns, id).not.toBe("missing");
    for (const n of ns) { expect(n, id).toBeGreaterThanOrEqual(3); expect(n, id).toBeLessThanOrEqual(6); }
  }
  // the four Gauss symmetries are variants of one figure
  expect(await page.evaluate(() => __qz.FIGURES.f03GaussSym.vars[0][2].map(o => o[0]))).toEqual(["sfera", "filo", "piano", "duepiani"]);
  expect(errors).toEqual([]);
});

test("f03 figures 6-10 exist", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  for (const [id, ns] of await stepCounts(page, F03B)) {
    expect(ns, id).not.toBe("missing");
    for (const n of ns) { expect(n, id).toBeGreaterThanOrEqual(3); expect(n, id).toBeLessThanOrEqual(6); }
  }
  const vars = await page.evaluate(() => ["f03Conduttore", "f03Condensatore"].map(id => __qz.FIGURES[id].vars[0][2].map(o => o[0])));
  expect(vars).toEqual([["induzione", "cavita", "carica"], ["piano", "sferico", "cilindrico"]]);
  expect(errors).toEqual([]);
});

// The numbers a figure prints follow the formulas of the slides (read from the SVG text at given slider values).
test("f03 figures 6-10: printed values follow the slides", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  const read = (id, opt, step, vals) => page.evaluate(([id, opt, step, vals]) => {
    __qz.openFigure(id, 0, opt ? { opt, step: -1, hl: [], note: "" } : null); __qz.figGo(step);
    for (const [k, v] of Object.entries(vals || {})) { const inp = document.querySelector(`#figCtl input[data-k="${k}"]`); inp.value = v; inp.dispatchEvent(new Event("input", { bubbles: true })); }
    const t = document.querySelector("#figSvg svg").textContent; __qz.figClose(); return t;
  }, [id, opt, step, vals]);
  // parallel plates, A = 100 cm², d = 1 mm, Q = 10 nC: C = ε0A/d = 88,54 pF, V = Q/C = 112,94 V, U = Q²/2C = 0,56 µJ
  const cap = await read("f03Condensatore", { g: "piano" }, 2, { A: 100, d: 1, Q: 10 });
  expect(cap).toContain("C = 88,54 pF"); expect(cap).toContain("V = 112,94 V");
  expect(await read("f03Condensatore", { g: "piano" }, 3, { A: 100, d: 1, Q: 10 })).toContain("U = Q²/2C = 0,56 µJ");
  // far field of the dipole: on the axis twice as strong as on the plane
  expect(await read("f03Dipolo", null, 1, { th: 0 })).toContain("E = 2 ×");
  expect(await read("f03Dipolo", null, 1, { th: 90 })).toContain("E = 1 ×");
  // dipole in a uniform field: U = −pE cosθ
  expect(await read("f03Dipolo", null, 2, { al: 60 })).toContain("U = −pE cos θ = −0,5 pE");
  // centre of the triangle: pulled back in the plane, pushed away along the axis
  expect(await read("f03Equilibrio", null, 1, { s: 10 })).toContain("verso C");
  expect(await read("f03Equilibrio", null, 2, { z: 20 })).toContain("via da C");
  expect(errors).toEqual([]);
});

test("figure ids and Reti scene ids never overlap", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openSite(page);
  const both = await page.evaluate(() => Object.keys(__qz.FIGURES).filter(id => id in __qz.SCENES));
  expect(both).toEqual([]);
  expect(errors).toEqual([]);
});

test("f03 chapter: scene blocks open the figures docked, labelled «Figura»", async ({ page }, info) => {
  const errors = await openFisica2(page);
  const bad = await page.evaluate(([ids, F03_SEC]) => {
    const c = __qz.CO_BY.f03, out = [];
    for (const id of ids) if (!c.scenes.includes(id)) out.push("not in scenes " + id);
    const heads = c.body.flatMap((b, k) => (b[0] === "h" ? [k] : []));
    c.body.forEach((b, k) => {
      if (b[0] !== "scene") return;
      if (!__qz.FIGURES[b[1]]) { out.push("no figure " + b[1]); return; }
      if (!c.scenes.includes(b[1])) out.push("block not in scenes " + b[1]);
      __qz.openFigure(b[1], 0, { opt: b[3] || undefined, step: -1, hl: [], note: "" });
      const n = __qz.FG.fg.steps.length; __qz.figClose();
      if (!(b[2] >= 0 && b[2] < n)) out.push("step " + b[1] + "#" + b[2]);
      if (/[$<]/.test(b[4])) out.push("caption with markup " + b[1]);
      // the section the block sits in (index of the last heading before it)
      const sec = heads.filter(h => h < k).length - 1;
      const want = F03_SEC[b[1]];
      if (sec !== want) out.push(`${b[1]} in section ${sec + 1}`);
    });
    for (const id of ids) if (c.body.filter(b => b[0] === "scene" && b[1] === id).length !== 1) out.push("not one block " + id);
    return out;
  }, [F03, F03_SEC]);
  expect(bad).toEqual([]);
  await page.locator("#coOpen").click();
  await page.locator('[data-co="f03"]').click();
  const block = page.locator(".c-scene").first();
  await expect(block.locator(".c-scbtn")).toContainText("Figura · ");
  expect((await page.locator("#coBody .c-scbtn").allTextContents()).filter(t => !t.includes("Figura · "))).toEqual([]);
  expect(await page.locator("#coBody .c-scbtn").count()).toBe(10);
  await block.locator(".c-scbtn").click();
  await expect(page.locator(".c-scene.on .figin")).toBeVisible();
  await expect(page.locator(".c-scene.on #figSvg svg")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

// Task 4 of f04: the first six figures of chapter f04 (sections 1-8) and their scene blocks.
const F04A = ["f04Drift", "f04Relativita", "f04Ciclotrone", "f04Bottiglia", "f04FiloCurvo", "f04Spira"];
const F04_SEC = { f04Drift: 0, f04Relativita: 4, f04Ciclotrone: 5, f04Bottiglia: 5, f04FiloCurvo: 6, f04Spira: 7 };
/** Reads the SVG text of a figure at a step, with the given variant and slider values. */
const readFig = (page, id, opt, step, vals) => page.evaluate(([id, opt, step, vals]) => {
  __qz.openFigure(id, 0, opt ? { opt, step: -1, hl: [], note: "" } : null); __qz.figGo(step);
  for (const [k, v] of Object.entries(vals || {})) { const inp = document.querySelector(`#figCtl input[data-k="${k}"]`); inp.value = v; inp.dispatchEvent(new Event("input", { bubbles: true })); }
  const t = document.querySelector("#figSvg svg").textContent; __qz.figClose(); return t;
}, [id, opt, step, vals]);

test("f04 figures 1-6 exist", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  for (const [id, ns] of await stepCounts(page, F04A)) {
    expect(ns, id).not.toBe("missing");
    for (const n of ns) { expect(n, id).toBeGreaterThanOrEqual(3); expect(n, id).toBeLessThanOrEqual(6); }
  }
  expect(await page.evaluate(() => __qz.FIGURES.f04Relativita.vars[0][2].map(o => o[0]))).toEqual(["lab", "carica"]);
  // each figure has one scene block in the f04 chapter, in its section
  const bad = await page.evaluate(([ids, SEC]) => {
    const c = __qz.CO_BY.f04, out = [];
    const heads = c.body.flatMap((b, k) => (b[0] === "h" ? [k] : []));
    for (const id of ids) {
      if (!c.scenes.includes(id)) out.push("not in scenes " + id);
      const ks = c.body.flatMap((b, k) => (b[0] === "scene" && b[1] === id ? [k] : []));
      if (ks.length !== 1) { out.push("not one block " + id); continue; }
      const b = c.body[ks[0]];
      __qz.openFigure(id, 0, { opt: b[3] || undefined, step: -1, hl: [], note: "" });
      const n = __qz.FG.fg.steps.length; __qz.figClose();
      if (!(b[2] >= 0 && b[2] < n)) out.push("step " + id + "#" + b[2]);
      if (/[$<]/.test(b[4])) out.push("caption with markup " + id);
      const sec = heads.filter(h => h < ks[0]).length - 1;
      if (sec !== SEC[id]) out.push(`${id} in section ${sec + 1}`);
    }
    return out;
  }, [F04A, F04_SEC]);
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

// The engine splits a step text on "|" into paragraphs: a "|" inside a sentence (|v|) would break it and leak the bold.
test("figure step texts: every paragraph is whole", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  const bad = await page.evaluate(() => {
    const out = [];
    for (const id of Object.keys(__qz.FIGURES)) {
      const f = __qz.FIGURES[id], vars = f.vars || [];
      let list = [{}];
      for (const [k, , opts] of vars) list = list.flatMap(o => opts.map(([v]) => Object.assign({}, o, { [k]: v })));
      for (const opt of list) {
        __qz.openFigure(id, 0, { opt, step: -1, hl: [], note: "" });
        __qz.FG.fg.steps.forEach((st, i) => st.text.split("|").forEach(p => {
          if ((p.match(/\*\*/g) || []).length % 2) out.push(`${id} #${i}: odd ** in «${p.slice(0, 30)}»`);
          // a stray fragment such as the «v» of |v|: a real paragraph has more than a few letters
          if ((p.match(/\p{L}/gu) || []).length < 5) out.push(`${id} #${i}: broken paragraph «${p.slice(0, 30)}»`);
        }));
        __qz.figClose();
      }
    }
    return out;
  });
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test("f04 figures 1-6: printed values follow the slides", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  // proton-like charge: q = +e, m = 1 u, v = 10⁶ m/s, B = 1 T: r = mv/qB = 1,04 cm; θ = 60°: a helix with a pitch
  const base = { q: 1, m: 1, v: 1, B: 1 };
  expect(await readFig(page, "f04Ciclotrone", null, 1, base)).toContain("r = 1,04 cm");
  expect(await readFig(page, "f04Ciclotrone", null, 2, { ...base, th: 90 })).toContain("r = 1,04 cm");
  const hel = await readFig(page, "f04Ciclotrone", null, 2, { ...base, th: 60 });
  expect(hel).toContain("passo"); expect(hel).toContain("r = 0,9 cm"); expect(hel).toContain("3,26 cm");
  // loop in a uniform field: U = −μB cos θ, stable at θ = 0, unstable at θ = 180°
  expect(await readFig(page, "f04Spira", null, 2, { th: 0 })).toContain("equilibrio stabile");
  expect(await readFig(page, "f04Spira", null, 2, { th: 180 })).toContain("equilibrio instabile");
  expect(await readFig(page, "f04Spira", null, 2, { th: 60 })).toContain("U = −0,5 μB");
  // the magnetic bottle: |v| stays constant while v_z changes
  expect(await readFig(page, "f04Bottiglia", null, 2, { t: 0.4 })).toContain("|v| = v₀");
  expect(errors).toEqual([]);
});

test("f04 figures: force directions follow the sign", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  for (const step of [0, 1]) {
    const pos = await readFig(page, "f04Ciclotrone", null, step, { q: 1 }), neg = await readFig(page, "f04Ciclotrone", null, step, { q: -1 });
    expect(pos).toContain("senso orario"); expect(pos).not.toContain("antiorario");
    expect(neg).toContain("senso antiorario");
  }
  // the axial force in the bottle always points back to the centre
  expect(await readFig(page, "f04Bottiglia", null, 1, { z: 0.6 })).toContain("Fz verso il centro");
  expect(await readFig(page, "f04Bottiglia", null, 1, { z: -0.6 })).toContain("Fz verso il centro");
  // drawn directions: the helix's v⊥ (front of the orbit) goes up for q > 0 and down for q < 0 (ω = −qB/m, B to the right),
  // and the thick Fz arrow of the bottle points to the centre on both sides
  const geo = (id, step, vals, sel, fn) => page.evaluate(([id, step, vals, sel, fn]) => {
    __qz.openFigure(id, 0); __qz.figGo(step);
    for (const [k, v] of Object.entries(vals)) { const inp = document.querySelector(`#figCtl input[data-k="${k}"]`); inp.value = v; inp.dispatchEvent(new Event("input", { bubbles: true })); }
    const el = document.querySelector("#figSvg " + sel), r = el ? (fn === "attr" ? el.dataset.vperp : (+el.getAttribute("x2")) - (+el.getAttribute("x1"))) : null;
    __qz.figClose(); return r;
  }, [id, step, vals, sel, fn]);
  expect(await geo("f04Ciclotrone", 2, { q: 1, th: 60 }, "[data-vperp]", "attr")).toBe("su");
  expect(await geo("f04Ciclotrone", 2, { q: -1, th: 60 }, "[data-vperp]", "attr")).toBe("giu");
  expect(await geo("f04Bottiglia", 1, { z: 0.6 }, ".ph-arrow.ph-hl.ph-thick line", "dx")).toBeLessThan(0);
  expect(await geo("f04Bottiglia", 1, { z: -0.6 }, ".ph-arrow.ph-hl.ph-thick line", "dx")).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

// Task 5 of f04: figures 7-12 (sections 8-12) and their scene blocks.
const F04B = ["f04Barretta", "f04Ampere", "f04BiotSavart", "f04FiliParalleli", "f04SpiraAsse", "f04Solenoide"];
// section of each scene block, by id or by id/variant (f04Ampere has one block per variant: wires and thick wire in §9, toroid in §12)
const F04B_SEC = { f04Barretta: 7, "f04Ampere/fili": 8, "f04Ampere/spesso": 8, "f04Ampere/toroide": 11, f04BiotSavart: 9, f04FiliParalleli: 10, f04SpiraAsse: 11, f04Solenoide: 11 };

test("f04 figures 7-12 exist", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  for (const [id, ns] of await stepCounts(page, F04B)) {
    expect(ns, id).not.toBe("missing");
    for (const n of ns) { expect(n, id).toBeGreaterThanOrEqual(3); expect(n, id).toBeLessThanOrEqual(6); }
  }
  expect(await page.evaluate(() => __qz.FIGURES.f04Ampere.vars[0][2].map(o => o[0]))).toEqual(["fili", "toroide", "spesso"]);
  // registered after the first six, in the order of the course
  expect(await page.evaluate(() => Object.keys(__qz.FIGURES).filter(k => k.startsWith("f04")))).toEqual([...F04A, ...F04B]);
  // one scene block per figure (per variant for a figure with variants), each in its section
  const bad = await page.evaluate(([ids, SEC]) => {
    const c = __qz.CO_BY.f04, out = [], seen = {};
    const heads = c.body.flatMap((b, k) => (b[0] === "h" ? [k] : []));
    for (const id of ids) if (!c.scenes.includes(id)) out.push("not in scenes " + id);
    c.body.forEach((b, k) => {
      if (b[0] !== "scene" || !ids.includes(b[1])) return;
      const id = b[1], f = __qz.FIGURES[id], v = f.vars ? f.vars[0][0] : null;
      const key = v ? `${id}/${(b[3] && b[3][v]) || f.def[v]}` : id;
      seen[key] = (seen[key] || 0) + 1;
      __qz.openFigure(id, 0, { opt: b[3] || undefined, step: -1, hl: [], note: "" });
      const n = __qz.FG.fg.steps.length; __qz.figClose();
      if (!(b[2] >= 0 && b[2] < n)) out.push("step " + key + "#" + b[2]);
      if (/[$<|]/.test(b[4])) out.push("caption with markup " + key);
      const sec = heads.filter(h => h < k).length - 1;
      if (sec !== SEC[key]) out.push(`${key} in section ${sec + 1}`);
    });
    for (const key of Object.keys(SEC)) if (seen[key] !== 1) out.push(`${seen[key] || 0} blocks for ${key}`);
    return out;
  }, [F04B, F04B_SEC]);
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test("f04 figures 7-12: printed values follow the slides", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  // definition of the ampere: 1 A, 1 A, 1 m → 2·10⁻⁷ N/m; same direction attract, opposite repel
  const same = await readFig(page, "f04FiliParalleli", null, 1, { I1: 1, I2: 1, r: 1, d2: 1 });
  expect(same).toContain("2 × 10⁻⁷ N/m"); expect(same).toContain("si attraggono"); expect(same).not.toContain("respingono");
  const opp = await readFig(page, "f04FiliParalleli", null, 1, { I1: 1, I2: 1, r: 1, d2: -1 });
  expect(opp).toContain("2 × 10⁻⁷ N/m"); expect(opp).toContain("si respingono");
  expect(await readFig(page, "f04FiliParalleli", null, 1, { I1: 10, I2: 10, r: 0.1, d2: 1 })).toContain("2 × 10⁻⁴ N/m");
  // toroid: B = μ₀Ni/2πr only inside (a = 4 cm, b = 8 cm), zero in the hole and outside
  const tor = { g: "toroide" };
  const inside = await readFig(page, "f04Ampere", tor, 1, { r: 6 });
  expect(inside).toContain("B = μ₀Ni/2πr"); expect(inside).not.toContain("B = 0");
  expect(await readFig(page, "f04Ampere", tor, 1, { r: 10 })).toContain("B = 0");
  expect(await readFig(page, "f04Ampere", tor, 1, { r: 2 })).toContain("B = 0");
  // thick wire: B ∝ r inside, ∝ 1/r outside, continuous at R; at R/2 and at 2R it is half the surface value
  const spesso = { g: "spesso" };
  const half = await readFig(page, "f04Ampere", spesso, 0, { r: 0.5 });
  expect(half).toContain("concatenata: I·r²/R² = 0,25 I"); expect(half).toContain("B = μ₀Ir/2πR² = 0,50 B(R)");
  expect(await readFig(page, "f04Ampere", spesso, 0, { r: 2 })).toContain("B = μ₀I/2πr = 0,50 B(R)");
  expect(await readFig(page, "f04Ampere", spesso, 1, { r: 0.5 })).toContain("B = 0,50 B(R)");
  expect(await readFig(page, "f04Ampere", spesso, 1, { r: 2 })).toContain("B = 0,50 B(R)");
  expect(await readFig(page, "f04Ampere", spesso, 1, { r: 1 })).toContain("B = 1,00 B(R)");
  expect(await readFig(page, "f04Ampere", spesso, 2, { r: 0.5, o: -1 })).toContain("∮B·ds = −0,25 μ₀I");
  expect(await readFig(page, "f04Ampere", spesso, 2, { r: 2, o: 1 })).toContain("∮B·ds = +1,00 μ₀I");
  const fili = { g: "fili" }; // the figure keeps the last variant, so name it
  // Ampère with three wires (+I, +I, −I): only concatenated currents, with sign; the path's sense flips it
  expect(await readFig(page, "f04Ampere", fili, 0, { p: 1 })).toContain("= +μ₀I");
  expect(await readFig(page, "f04Ampere", fili, 0, { p: 2 })).toContain("= 0");
  expect(await readFig(page, "f04Ampere", fili, 1, { p: 1, o: -1 })).toContain("= −μ₀I");
  // the numerical circulation of the drawn field agrees with μ₀ΣI
  expect(await readFig(page, "f04Ampere", fili, 2, { p: 2 })).toContain("numerica: 0,00 μ₀I");
  expect(await readFig(page, "f04Ampere", fili, 2, { p: 3 })).toContain("numerica: 1,00 μ₀I");
  // finite solenoid, R/ℓ = 0,1: centre 1/√1,04 = 0,98, end ½/√1,01 = 0,4975 → 0,50 (times μ₀nI)
  const sol = await readFig(page, "f04Solenoide", null, 1, { rl: 0.1, x: 0.5 });
  expect(sol).toContain("0,50 μ₀nI"); expect(sol).toContain("centro: 0,98 μ₀nI");
  // loop on the axis: far away B falls as 1/z³, doubling z divides B by almost 8
  expect(await readFig(page, "f04SpiraAsse", null, 2, { u: 5 })).toContain("B(z)/B(2z) = 7,66");
  expect(await readFig(page, "f04SpiraAsse", null, 1, { u: 0 })).toContain("B = μ₀I/2R");
  // bar on the rails: F = ibB = 0,5 N, Φ = bxB grows with x
  expect(await readFig(page, "f04Barretta", null, 1, { x: 1, s: 1 })).toContain("Φ = bxB = 0,1 Wb");
  expect(errors).toEqual([]);
});

test("f04 figures 7-12: directions follow the right-hand rule", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  // dB ∝ ds × e_r: ds up, P on the right → into the page; reversed current → out of the page; P on the line → zero
  const right = await readFig(page, "f04BiotSavart", null, 0, { s: 1, phi: 90 }), rev = await readFig(page, "f04BiotSavart", null, 0, { s: -1, phi: 90 });
  expect(right).toContain("dB entra nel foglio (⊗)"); expect(rev).toContain("dB esce dal foglio (⊙)");
  expect(await readFig(page, "f04BiotSavart", null, 0, { s: 1, phi: 270 })).toContain("dB esce dal foglio (⊙)");
  expect(await readFig(page, "f04BiotSavart", null, 0, { s: 1, phi: 0 })).toContain("dB = 0");
  // the bar: clockwise current goes right, reversed goes left (the drawn force arrow too)
  expect(await readFig(page, "f04Barretta", null, 0, { s: 1 })).toContain("F = ibB verso destra");
  expect(await readFig(page, "f04Barretta", null, 0, { s: -1 })).toContain("F = ibB verso sinistra");
  const fx = (id, step, vals) => page.evaluate(([id, step, vals]) => {
    __qz.openFigure(id, 0); __qz.figGo(step);
    for (const [k, v] of Object.entries(vals)) { const inp = document.querySelector(`#figCtl input[data-k="${k}"]`); inp.value = v; inp.dispatchEvent(new Event("input", { bubbles: true })); }
    const r = [...document.querySelectorAll("#figSvg [data-f] line")].map(l => Math.sign((+l.getAttribute("x2")) - (+l.getAttribute("x1"))));
    __qz.figClose(); return r;
  }, [id, step, vals]);
  expect(await fx("f04Barretta", 0, { s: 1 })).toEqual([1]);
  expect(await fx("f04Barretta", 0, { s: -1 })).toEqual([-1]);
  // parallel wires: force on wire 1 (left) and on wire 2 (right); same direction → towards each other
  expect(await fx("f04FiliParalleli", 1, { d2: 1 })).toEqual([1, -1]);
  expect(await fx("f04FiliParalleli", 1, { d2: -1 })).toEqual([-1, 1]);
  expect(errors).toEqual([]);
});

// Task 4 of f05: the six figures of sections 2-5 (induction) and their scene blocks.
const F05A = ["f05Barra", "f05SegnoFem", "f05Lenz", "f05CampoIndotto", "f05Alternatore", "f05Felici"];
const F05_SEC = { f05Barra: 1, f05SegnoFem: 1, f05Lenz: 2, f05CampoIndotto: 3, f05Alternatore: 4, f05Felici: 4 };

test("f05 figures 1-6 exist", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  for (const [id, ns] of await stepCounts(page, F05A)) {
    expect(ns, id).not.toBe("missing");
    for (const n of ns) { expect(n, id).toBeGreaterThanOrEqual(3); expect(n, id).toBeLessThanOrEqual(6); }
  }
  expect(await page.evaluate(() => __qz.FIGURES.f05Lenz.vars[0][2].map(o => o[0]))).toEqual(["N", "S"]);
  // registered after the f04 figures, in the order of the course
  expect(await page.evaluate(() => Object.keys(__qz.FIGURES).filter(k => k.startsWith("f05")).slice(0, 6))).toEqual(F05A);
  // each figure has one scene block in the f05 chapter, in its section
  const bad = await page.evaluate(([ids, SEC]) => {
    const c = __qz.CO_BY.f05, out = [];
    const heads = c.body.flatMap((b, k) => (b[0] === "h" ? [k] : []));
    for (const id of ids) {
      if (!c.scenes.includes(id)) out.push("not in scenes " + id);
      const ks = c.body.flatMap((b, k) => (b[0] === "scene" && b[1] === id ? [k] : []));
      if (ks.length !== 1) { out.push("not one block " + id); continue; }
      const b = c.body[ks[0]];
      __qz.openFigure(id, 0, { opt: b[3] || undefined, step: -1, hl: [], note: "" });
      const n = __qz.FG.fg.steps.length; __qz.figClose();
      if (!(b[2] >= 0 && b[2] < n)) out.push("step " + id + "#" + b[2]);
      if (/[$<|]/.test(b[4])) out.push("caption with markup " + id);
      const sec = heads.filter(h => h < ks[0]).length - 1;
      if (sec !== SEC[id]) out.push(`${id} in section ${sec + 1}`);
    }
    return out;
  }, [F05A, F05_SEC]);
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test("f05 figures 1-6: printed values follow the slides", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  // moving bar (slide p. 36): w = 0,1 m, B = 1 T, v = 1 m/s, R = 1 Ω → |ℰ| = 0,1 V, |I| = 0,1 A, F = 0,01 N, 𝒫 = 0,01 W
  const bar = await readFig(page, "f05Barra", null, 3, { v: 1, B: 1, w: 0.1, R: 1 });
  for (const s of ["0,1 V", "0,1 A", "0,01 N", "0,01 W"]) expect(bar).toContain(s);
  // field induced by a long solenoid (§4): R = 1 m, dB/dt = 1 T/s → r/2 · dB/dt inside, R²/2r · dB/dt outside
  expect(await readFig(page, "f05CampoIndotto", null, 3, { R: 1, db: 1, r: 0.5 })).toContain("E = 0,25 V/m");
  expect(await readFig(page, "f05CampoIndotto", null, 3, { R: 1, db: 1, r: 2 })).toContain("E = 0,25 V/m");
  expect(await readFig(page, "f05CampoIndotto", null, 1, { R: 1, db: 1, r: 0.5 })).toContain("E = 0,25 V/m");
  expect(await readFig(page, "f05CampoIndotto", null, 2, { R: 1, db: 1, r: 2 })).toContain("E = 0,25 V/m");
  // alternator (slides pp. 70-76): ℰmax = BSω
  expect(await readFig(page, "f05Alternatore", null, 1, { B: 1, S: 0.01, w: 100 })).toContain("ℰmax = 1 V");
  expect(await readFig(page, "f05Alternatore", null, 1, { B: 1, S: 0.01, w: 200 })).toContain("ℰmax = 2 V");
  // Felici, Palmieri's coil (slide p. 77): N = 3000, Σ = 0,04 m², R = 1000 Ω, B = 0,4 × 10⁻⁴ T → the same q at any flip time
  const fast = await readFig(page, "f05Felici", null, 1, { tau: 0.2 }), slow = await readFig(page, "f05Felici", null, 1, { tau: 1.5 });
  expect(fast).toContain("q = 9,6 × 10⁻⁶ C"); expect(slow).toContain("q = 9,6 × 10⁻⁶ C");
  const imax = t => (t.match(/Imax = ([^A]+) A/) || [])[1];
  expect(imax(fast)).toBeTruthy(); expect(imax(fast)).not.toBe(imax(slow));
  expect(errors).toEqual([]);
});

// Review Focus 1: in every case the induced current opposes the change of flux (Lenz).
test("f05 figures: induced current opposes the change", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  // magnet and loop, sense seen from the magnet (summary table of slide p. 27)
  const sense = t => (t.match(/corrente: (antioraria|oraria|nessuna)/) || [])[1];
  const lenz = {};
  for (const polo of ["N", "S"]) for (const m of [1, 0, -1]) {
    const t = await readFig(page, "f05Lenz", { polo }, 1, { m });
    lenz[polo + m] = sense(t);
    if (m === 1) expect(t).toContain("B₂ opposto a B₁");
    if (m === -1) expect(t).toContain("B₂ concorde con B₁");
  }
  expect(lenz).toEqual({ N1: "antioraria", N0: "nessuna", "N-1": "oraria", S1: "oraria", S0: "nessuna", "S-1": "antioraria" });
  for (const polo of ["N", "S"]) {
    const n = await page.evaluate(polo => { __qz.openFigure("f05Lenz", 0, { opt: { polo }, step: -1, hl: [], note: "" }); const n = __qz.FG.fg.steps.length; __qz.figClose(); return n; }, polo);
    expect(await readFig(page, "f05Lenz", { polo }, n - 1, {})).toContain("violerebbe l'energia");
  }
  // moving bar: v and −v give opposite senses, the force is always opposite to v
  const bs = t => (t.match(/I in senso (antiorario|orario)/) || [])[1];
  expect(bs(await readFig(page, "f05Barra", null, 2, { v: 1 }))).toBe("orario");
  expect(bs(await readFig(page, "f05Barra", null, 2, { v: -1 }))).toBe("antiorario");
  const fx = (id, step, vals) => page.evaluate(([id, step, vals]) => {
    __qz.openFigure(id, 0); __qz.figGo(step);
    for (const [k, v] of Object.entries(vals)) { const inp = document.querySelector(`#figCtl input[data-k="${k}"]`); inp.value = v; inp.dispatchEvent(new Event("input", { bubbles: true })); }
    const r = [...document.querySelectorAll("#figSvg [data-f] line")].map(l => Math.sign((+l.getAttribute("x2")) - (+l.getAttribute("x1"))));
    __qz.figClose(); return r;
  }, [id, step, vals]);
  for (const v of [2, 1, -1, -2]) expect(await fx("f05Barra", 2, { v }), "v = " + v).toEqual([-Math.sign(v)]);
  expect(await fx("f05Barra", 2, { v: 0 })).toEqual([]);
  // sign of the emf: flux growing → ℰ < 0, opposite sense; B reversed → opposite current
  const sf = {};
  for (const b of [1, -1]) for (const d of [1, -1]) {
    const t = await readFig(page, "f05SegnoFem", null, 3, { b, d });
    expect(t).toContain(d > 0 ? "ℰ < 0" : "ℰ > 0");
    expect(t).toContain(d > 0 ? "B₂ opposto a B" : "B₂ concorde con B");
    sf[`${b},${d}`] = bs(t);
  }
  expect(sf).toEqual({ "1,1": "orario", "1,-1": "antiorario", "-1,1": "antiorario", "-1,-1": "orario" });
  // solenoid with B out of the page: B growing → E clockwise, B falling → anticlockwise
  const es = t => (t.match(/E in senso (antiorario|orario)/) || [])[1];
  for (const step of [0, 1, 2]) {
    expect(es(await readFig(page, "f05CampoIndotto", null, step, { db: 1 }))).toBe("orario");
    expect(es(await readFig(page, "f05CampoIndotto", null, step, { db: -1 }))).toBe("antiorario");
  }
  expect(errors).toEqual([]);
});

// Task 5 of f05: the six figures of sections 6-10 (inductance and Maxwell) and their scene blocks.
const F05B = ["f05Mutua", "f05EnergiaSol", "f05Coassiale", "f05Condensatore", "f05Gauge", "f05Onda"];
const F05B_SEC = { f05Mutua: 5, f05EnergiaSol: 6, f05Coassiale: 6, f05Condensatore: 7, f05Gauge: 8, f05Onda: 9 };

test("f05 figures 7-12 exist", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  for (const [id, ns] of await stepCounts(page, F05B)) {
    expect(ns, id).not.toBe("missing");
    for (const n of ns) { expect(n, id).toBeGreaterThanOrEqual(3); expect(n, id).toBeLessThanOrEqual(6); }
  }
  // registered after the first six, in the order of the course
  expect(await page.evaluate(() => Object.keys(__qz.FIGURES).filter(k => k.startsWith("f05")))).toEqual([...F05A, ...F05B]);
  // each figure has one scene block in the f05 chapter, in its section
  const bad = await page.evaluate(([ids, SEC]) => {
    const c = __qz.CO_BY.f05, out = [];
    const heads = c.body.flatMap((b, k) => (b[0] === "h" ? [k] : []));
    for (const id of ids) {
      if (!c.scenes.includes(id)) out.push("not in scenes " + id);
      const ks = c.body.flatMap((b, k) => (b[0] === "scene" && b[1] === id ? [k] : []));
      if (ks.length !== 1) { out.push("not one block " + id); continue; }
      const b = c.body[ks[0]];
      __qz.openFigure(id, 0, { opt: b[3] || undefined, step: -1, hl: [], note: "" });
      const n = __qz.FG.fg.steps.length; __qz.figClose();
      if (!(b[2] >= 0 && b[2] < n)) out.push("step " + id + "#" + b[2]);
      if (/[$<|]/.test(b[4])) out.push("caption with markup " + id);
      const sec = heads.filter(h => h < ks[0]).length - 1;
      if (sec !== SEC[id]) out.push(`${id} in section ${sec + 1}`);
    }
    return out;
  }, [F05B, F05B_SEC]);
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test("f05 figures 7-12: printed values follow the slides", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  // capacitor with circular plates (slides pp. 160-163): r = 10 cm, E0 = 10³ V/m, ω = 10⁷ rad/s → B = 5,6 × 10⁻⁹ T, ℰi = 0,01 V
  expect(await readFig(page, "f05Condensatore", null, 1, { r: 10, E0: 1000, w: 1 })).toContain("5,6 × 10⁻⁹ T");
  expect(await readFig(page, "f05Condensatore", null, 3, { rt: 10, w: 1 })).toContain("ℰi = 0,01 V");
  // slider values persist across steps: r = 25 cm (outside the plates) in the B(r) step must not move the toroid
  const tor = await page.evaluate(() => {
    __qz.openFigure("f05Condensatore", 0); __qz.figGo(1);
    const inp = document.querySelector('#figCtl input[data-k="r"]'); inp.value = 25; inp.dispatchEvent(new Event("input", { bubbles: true }));
    __qz.figGo(3); const t = document.querySelector("#figSvg svg").textContent; __qz.figClose(); return t;
  });
  expect(tor).not.toContain("0,025"); expect(tor).toContain("ℰi = 0,01 V");
  // coaxial cable (slides pp. 139-143): R₂/R₁ = e → L/a = μ₀/2π = 2 × 10⁻⁷ H/m
  expect(await readFig(page, "f05Coassiale", null, 2, { k: Math.E })).toContain("L/a = 2 × 10⁻⁷ H/m");
  // solenoid (slides pp. 137-138): L by flux = L by energy, at two different settings
  const Ls = t => [(t.match(/L dal flusso = ([^H]+) H/) || [])[1], (t.match(/L dall'energia = ([^H]+) H/) || [])[1]];
  const sol = [];
  for (const vals of [{ n: 1000, r: 2, l: 0.5, I: 1 }, { n: 3000, r: 5, l: 1, I: 4 }]) {
    const [a, b] = Ls(await readFig(page, "f05EnergiaSol", null, 2, vals));
    expect(a, JSON.stringify(vals)).toBeTruthy(); expect(b).toBe(a); sol.push(a);
  }
  expect(sol[0]).toBe("7,9 × 10⁻⁴"); expect(sol[1]).not.toBe(sol[0]);
  // mutual induction (slides pp. 80-91): constant I₁ → ℰ₂ = 0, a ramp → ℰ₂ = −M dI₁/dt
  const zero = /ℰ₂ = 0(?![,\d])/;
  expect(await readFig(page, "f05Mutua", null, 2, { di: 0 })).toMatch(zero);
  expect(await readFig(page, "f05Mutua", null, 2, { di: 2 })).not.toMatch(zero);
  expect(await readFig(page, "f05Mutua", null, 1, { t: 1.5 })).toMatch(zero);
  expect(await readFig(page, "f05Mutua", null, 1, { t: 0.5 })).toContain("ℰ₂ = −M dI₁/dt = −5,03 × 10⁻⁴ V");
  expect(await readFig(page, "f05Mutua", null, 0, {})).toContain("M = μ₀N₁N₂S/ℓ = 2,51 × 10⁻⁴ H");
  // gauge (slides pp. 192-197): ψ changes A and φ, not E and B; changing A alone would change E
  const EB = t => [(t.match(/E = \([^)]*\) V\/m/) || [])[0], (t.match(/B = \([^)]*\) T/) || [])[0]];
  const g0 = await readFig(page, "f05Gauge", null, 2, { s: 0 }), g1 = await readFig(page, "f05Gauge", null, 2, { s: 1 });
  expect(EB(g0)[0]).toBeTruthy(); expect(EB(g0)[1]).toBeTruthy(); expect(EB(g1)).toEqual(EB(g0));
  expect(g1).not.toBe(g0);
  expect(EB(await readFig(page, "f05Gauge", null, 1, { s: 1 }))[0]).not.toBe(EB(g0)[0]);
  expect(errors).toEqual([]);
});

// Task 4 of f06: the five figures of sections 2-6 (plane waves) and their scene blocks.
const F06A = ["f06Fronte", "f06Gamma", "f06Impulso", "f06OndaPiana", "f06Polarizzazione"];
const F06_SEC = { f06Fronte: 1, f06Gamma: 1, f06Impulso: 2, f06OndaPiana: 3, f06Polarizzazione: 5 };

test("f06 figures 1-5 exist", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  for (const [id, ns] of await stepCounts(page, F06A)) {
    expect(ns, id).not.toBe("missing");
    for (const n of ns) { expect(n, id).toBeGreaterThanOrEqual(3); expect(n, id).toBeLessThanOrEqual(6); }
  }
  expect(await page.evaluate(() => __qz.FIGURES.f06Gamma.vars[0][2].map(o => o[0]))).toEqual(["G2", "G1"]);
  // registered after the f05 figures, in the order of the course
  expect(await page.evaluate(() => Object.keys(__qz.FIGURES).filter(k => k.startsWith("f06")).slice(0, 5))).toEqual(F06A);
  // each figure has one scene block in the f06 chapter, in its section
  const bad = await page.evaluate(([ids, SEC]) => {
    const c = __qz.CO_BY.f06, out = [];
    const heads = c.body.flatMap((b, k) => (b[0] === "h" ? [k] : []));
    for (const id of ids) {
      if (!c.scenes.includes(id)) out.push("not in scenes " + id);
      const ks = c.body.flatMap((b, k) => (b[0] === "scene" && b[1] === id ? [k] : []));
      if (ks.length !== 1) { out.push("not one block " + id); continue; }
      const b = c.body[ks[0]];
      __qz.openFigure(id, 0, { opt: b[3] || undefined, step: -1, hl: [], note: "" });
      const n = __qz.FG.fg.steps.length; __qz.figClose();
      if (!(b[2] >= 0 && b[2] < n)) out.push("step " + id + "#" + b[2]);
      if (/[$<|]/.test(b[4])) out.push("caption with markup " + id);
      const sec = heads.filter(h => h < ks[0]).length - 1;
      if (sec !== SEC[id]) out.push(`${id} in section ${sec + 1}`);
    }
    return out;
  }, [F06A, F06_SEC]);
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

/** Number of steps of a figure (default variant). */
const nSteps = (page, id, opt) => page.evaluate(([id, opt]) => {
  __qz.openFigure(id, 0, opt ? { opt, step: -1, hl: [], note: "" } : null); const n = __qz.FG.fg.steps.length; __qz.figClose(); return n;
}, [id, opt]);

test("f06 figures 1-5: printed values follow the slides", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  // Example 13.1 (slides pp. 157-161): ν = 7,5 × 10¹⁴ Hz → λ = 0,4 μm, k = 1,57 × 10⁷ rad/m, ω = 4,71 × 10¹⁵ rad/s
  const ex = await readFig(page, "f06OndaPiana", null, (await nSteps(page, "f06OndaPiana")) - 1, {});
  for (const s of ["λ = 0,4 μm", "k = 1,57 × 10⁷ rad/m", "ω = 4,71 × 10¹⁵ rad/s", "ν = 7,5 × 10¹⁴ Hz"]) expect(ex).toContain(s);
  // the λ slider at 0,4 μm gives the same numbers
  const sl = await readFig(page, "f06OndaPiana", null, 2, { lam: 0.4 });
  for (const s of ["k = 1,57 × 10⁷ rad/m", "ω = 4,71 × 10¹⁵ rad/s", "T = λ/c = 1,33 × 10⁻¹⁵ s"]) expect(sl).toContain(s);
  expect(await readFig(page, "f06OndaPiana", null, 2, { lam: 0.8 })).toContain("k = 7,85 × 10⁶ rad/m");
  // Example 13.1, E0 = 10³ V/m at θ = 30°
  const pol = await readFig(page, "f06Polarizzazione", null, (await nSteps(page, "f06Polarizzazione")) - 1, { th: 30 });
  for (const s of ["B0y = 1,67 × 10⁻⁶ T", "B0z = 2,89 × 10⁻⁶ T", "B0 = √(B0y² + B0z²) = 3,34 × 10⁻⁶ T"]) expect(pol).toContain(s);
  // kinds of polarization and sense of rotation (slides pp. 138-155)
  const kind = t => (t.match(/polarizzazione (lineare|ellittica|circolare)/) || [])[1];
  const rot = t => (t.match(/senso (antiorario|orario)/) || [])[1];
  expect(kind(await readFig(page, "f06Polarizzazione", null, 1, { d: 0, r: 1 }))).toBe("lineare");
  expect(kind(await readFig(page, "f06Polarizzazione", null, 1, { d: 180, r: 0.5 }))).toBe("lineare");
  const cp = await readFig(page, "f06Polarizzazione", null, 1, { d: 90, r: 1 }), cm = await readFig(page, "f06Polarizzazione", null, 1, { d: -90, r: 1 });
  expect(kind(cp)).toBe("circolare"); expect(kind(cm)).toBe("circolare");
  expect(kind(await readFig(page, "f06Polarizzazione", null, 1, { d: 90, r: 0.5 }))).toBe("ellittica");
  expect(kind(await readFig(page, "f06Polarizzazione", null, 1, { d: 45, r: 1 }))).toBe("ellittica");
  expect(rot(cp)).toBe("antiorario"); expect(rot(cm)).toBe("orario");
  expect(rot(await readFig(page, "f06Polarizzazione", null, 1, { d: 90, r: 2 }))).toBe("antiorario");
  expect(await readFig(page, "f06Polarizzazione", null, 2, { rnd: 1 })).toContain("non polarizzata");
  expect(await readFig(page, "f06Polarizzazione", null, 2, { rnd: 0, d: 90, r: 1 })).toContain("polarizzazione circolare");
  // the front: Faraday gives E = vB, Ampère-Maxwell c²B = vE, together v = c
  for (const g of ["G2", "G1"]) {
    const n = await nSteps(page, "f06Gamma", { g });
    expect(await readFig(page, "f06Gamma", { g }, n - 1, {}), g).toContain("v = c");
  }
  // flux while the front crosses the rectangle (a = 2, b = 4): vt − a inside, b − a once past b
  for (const g of ["G2", "G1"]) {
    const F = g === "G2" ? "B" : "E";
    const mid = await readFig(page, "f06Gamma", { g }, 1, { s: 3 }), past = await readFig(page, "f06Gamma", { g }, 1, { s: 5 });
    expect(mid).toContain(`Φ(${F}) = ${F}L(vt − a) = 1 ${F}L`);
    expect(past).toContain(`Φ(${F}) = ${F}L(b − a) = 2 ${F}L`); expect(past).toContain("b − a = 2"); expect(past).not.toContain("vt − a");
    expect(past).toContain(`dΦ(${F})/dt = 0`);
    expect(await readFig(page, "f06Gamma", { g }, 1, { s: 1 })).toContain(`Φ(${F}) = 0`);
  }
  expect(await readFig(page, "f06Gamma", { g: "G2" }, 2, {})).toContain("E = vB");
  expect(await readFig(page, "f06Gamma", { g: "G1" }, 2, {})).toContain("c²B = vE");
  expect(errors).toEqual([]);
});

// Review Focus 1: E ⊥ B, both ⊥ to propagation, and E × B points where the wave goes.
test("f06 figures: E x B along propagation", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  const U = { "+x": [1, 0, 0], "−x": [-1, 0, 0], "+y": [0, 1, 0], "−y": [0, -1, 0], "+z": [0, 0, 1], "−z": [0, 0, -1] };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const name = v => Object.keys(U).find(k => U[k].every((c, i) => c === v[i]));
  // plane wave towards +x and −x: E on y, B on z, S along the propagation
  for (const d of [1, -1]) for (const step of [1, 2]) {
    const t = await readFig(page, "f06OndaPiana", null, step, { d });
    const prop = (t.match(/propagazione verso ([+−]x)/) || [])[1], s = (t.match(/S = E × B\/μ₀ verso ([+−]x)/) || [])[1];
    expect(prop, `d = ${d}`).toBe(d > 0 ? "+x" : "−x");
    expect(s, `d = ${d}`).toBe(prop);
  }
  // B reverses with the direction of the wave (same E)
  const bz = t => (t.match(/in x = 0: E ([+−][xyz]), B ([+−][xyz])/) || []).slice(1);
  const [e1, b1] = bz(await readFig(page, "f06OndaPiana", null, 1, { d: 1, t: 0 })), [e2, b2] = bz(await readFig(page, "f06OndaPiana", null, 1, { d: -1, t: 0 }));
  expect(e1).toBe("+y"); expect(e2).toBe("+y"); expect(b1).toBe("+z"); expect(b2).toBe("−z");
  // the current sheet: on each side E ⊥ B and E × B points away from the sheet, as the front
  for (const step of [2, 3]) {
    const t = await readFig(page, "f06Fronte", null, step, { t: 2 });
    for (const [side, away] of [["x > 0", "+x"], ["x < 0", "−x"]]) {
      const m = t.match(new RegExp(side + ": E ([+−][xyz]), B ([+−][xyz]), E × B verso ([+−][xyz])"));
      expect(m, side + " #" + step).toBeTruthy();
      const [E, B] = [U[m[1]], U[m[2]]];
      expect(E[0], "E transverse").toBe(0); expect(B[0], "B transverse").toBe(0);
      expect(E.reduce((s, c, i) => s + c * B[i], 0), "E ⊥ B").toBe(0);
      expect(name(cross(E, B))).toBe(m[3]); expect(m[3]).toBe(away);
    }
  }
  expect(errors).toEqual([]);
});

// Task 5 of f06: the six figures of sections 7-10 (energy and radiation) and their scene blocks.
const F06B = ["f06Intensita", "f06Resistore", "f06Circuito", "f06Pressione", "f06Sferiche", "f06Dipolo"];
const F06B_SEC = { f06Intensita: 6, f06Resistore: 7, f06Circuito: 7, f06Pressione: 8, f06Sferiche: 9, f06Dipolo: 9 };

test("f06 figures 6-11 exist", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  for (const [id, ns] of await stepCounts(page, F06B)) {
    expect(ns, id).not.toBe("missing");
    for (const n of ns) { expect(n, id).toBeGreaterThanOrEqual(3); expect(n, id).toBeLessThanOrEqual(6); }
  }
  expect(await page.evaluate(() => __qz.FIGURES.f06Circuito.vars[0][2].map(o => o[0]))).toEqual(["I", "S"]);
  expect(await page.evaluate(() => __qz.FIGURES.f06Sferiche.vars[0][2].map(o => o[0]))).toEqual(["P", "C", "S"]);
  // registered after the first five, in the order of the course
  expect(await page.evaluate(() => Object.keys(__qz.FIGURES).filter(k => k.startsWith("f06")))).toEqual([...F06A, ...F06B]);
  // each figure has one scene block in the f06 chapter, in its section
  const bad = await page.evaluate(([ids, SEC]) => {
    const c = __qz.CO_BY.f06, out = [];
    const heads = c.body.flatMap((b, k) => (b[0] === "h" ? [k] : []));
    for (const id of ids) {
      if (!c.scenes.includes(id)) out.push("not in scenes " + id);
      const ks = c.body.flatMap((b, k) => (b[0] === "scene" && b[1] === id ? [k] : []));
      if (ks.length !== 1) { out.push("not one block " + id); continue; }
      const b = c.body[ks[0]];
      __qz.openFigure(id, 0, { opt: b[3] || undefined, step: -1, hl: [], note: "" });
      const n = __qz.FG.fg.steps.length; __qz.figClose();
      if (!(b[2] >= 0 && b[2] < n)) out.push("step " + id + "#" + b[2]);
      if (/[$<|]/.test(b[4])) out.push("caption with markup " + id);
      const sec = heads.filter(h => h < ks[0]).length - 1;
      if (sec !== SEC[id]) out.push(`${id} in section ${sec + 1}`);
    }
    return out;
  }, [F06B, F06B_SEC]);
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

// Review Focus 2 (max vs average, β) and 4 (fall-off laws): values at known inputs.
test("f06 figures 6-11: printed values follow the slides", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  // E0 = 10³ V/m: S max = ε₀cE₀², I = ½ε₀cE₀² (the average is half the maximum)
  for (const step of [1, 2]) {
    const t = await readFig(page, "f06Intensita", null, step, { E0: 1000 });
    expect(t, "#" + step).toContain("S max = 2,65 × 10³ W/m²"); expect(t, "#" + step).toContain("I = 1,33 × 10³ W/m²");
  }
  const i2 = await readFig(page, "f06Intensita", null, 2, { E0: 2000 });
  expect(i2).toContain("I = 5,31 × 10³ W/m²"); expect(i2).toContain("I × 4");
  // resistor: S · 2πaℓ = VI
  const r = await readFig(page, "f06Resistore", null, (await nSteps(page, "f06Resistore")) - 1, { V: 10, I: 2, a: 1, l: 1 });
  expect(r).toContain("S · 2πaℓ = 20 W"); expect(r).toContain("VI = 20 W");
  expect(await readFig(page, "f06Resistore", null, 0, { V: 0 })).not.toContain("lungo +x");
  expect(await readFig(page, "f06Resistore", null, (await nSteps(page, "f06Resistore")) - 1, { V: 10, I: 0, a: 1, l: 1 })).toContain("S · 2πaℓ = 0 W");
  // S points towards the axis on both sides of the resistor
  const rs = await readFig(page, "f06Resistore", null, 2, {});
  expect(rs).toContain("sopra: E +x, B +z, S −y (verso l'asse)"); expect(rs).toContain("sotto: E +x, B −z, S +y (verso l'asse)");
  // circuit: between the wires E × B goes from the battery to the lamp
  expect(await readFig(page, "f06Circuito", { c: "S" }, 1, {})).toContain("fra i fili: E −y, B −z, E × B verso +x");
  // switch open by default, next to the lamp: E only on the battery side, B = 0 and S = 0
  for (const c of ["I", "S"]) {
    const n = await nSteps(page, "f06Circuito", { c });
    const open = await page.evaluate(([c, n]) => {
      __qz.openFigure("f06Circuito", 0, { opt: { c }, step: -1, hl: [], note: "" }); __qz.figGo(n - 1);
      const svg = document.querySelector("#figSvg svg"), t = svg.textContent;
      const lines = [...svg.querySelectorAll("line")].map(l => [+l.getAttribute("x1"), +l.getAttribute("y1"), +l.getAttribute("x2"), +l.getAttribute("y2")]);
      __qz.figClose(); return { t, lines };
    }, [c, n]);
    expect(open.t, c).toContain("aperto: I = 0, quindi B = 0 e S = 0");
    expect(open.t, c).toContain("dalla parte della batteria E c'è, ma S = 0");
    // the open gap on the top wire (y = 70) lies right of every vertical E arrow (x = 96, 196)
    const top = open.lines.filter(l => l[1] === 70 && l[3] === 70).map(l => [Math.min(l[0], l[2]), Math.max(l[0], l[2])]).sort((a, b) => a[0] - b[0]);
    const gap = top[0][1];
    const eArrows = open.lines.filter(l => l[0] === l[2] && l[1] === 80 && l[3] > l[1]).map(l => l[0]);
    expect(eArrows.length, c).toBeGreaterThan(0);
    for (const x of eArrows) expect(x, c).toBeLessThan(gap);
    expect(await readFig(page, "f06Circuito", { c }, n - 1, { on: 1 }), c).toContain("chiuso: I ≠ 0, B ≠ 0, S ≠ 0");
  }
  // radiation pressure: I = 300 W/m² on A = 2 mm²
  const pa = await readFig(page, "f06Pressione", null, 0, { I: 300, A: 2 }), pr = await readFig(page, "f06Pressione", null, 1, { I: 300, A: 2 });
  expect(pa).toContain("Pr = 1 × 10⁻⁶ Pa"); expect(pa).toContain("F = 2 × 10⁻¹² N");
  expect(pr).toContain("Pr = 2 × 10⁻⁶ Pa"); expect(pr).toContain("F = 4 × 10⁻¹² N");
  expect(await readFig(page, "f06Pressione", null, 2, { b: 1, I: 300, A: 2 })).toContain("Pr = 1 × 10⁻⁶ Pa");
  expect(await readFig(page, "f06Pressione", null, 2, { b: 2, I: 300, A: 2 })).toContain("Pr = 2 × 10⁻⁶ Pa");
  const laser = await readFig(page, "f06Pressione", null, 3, { W: 0.6, A: 2 });
  for (const s of ["I = W/A = 300 W/m²", "Pr = 2 × 10⁻⁶ Pa", "F = 4 × 10⁻¹² N"]) expect(laser).toContain(s);
  // fall-off laws from r₀ to 2r₀: amplitude and intensity not mixed
  const fall = { S: ["ampiezza × 1/2", "intensità × 1/4"], C: ["ampiezza × 1/√2", "intensità × 1/2"], P: ["ampiezza × 1", "intensità × 1"] };
  for (const [w, [a, i]] of Object.entries(fall)) {
    const t = await readFig(page, "f06Sferiche", { w }, 1, { r: 2 });
    // anchored: «× 1/2» must not pass for «× 1/25», nor «× 1» for «× 1/2»
    const tok = x => new RegExp(x.replace(/[/√×]/g, m => "\\" + m) + "(?![\\d,/])");
    expect(t, w).toMatch(tok(a)); expect(t, w).toMatch(tok(i));
  }
  expect(await readFig(page, "f06Sferiche", { w: "P" }, 1, { r: 2 })).not.toContain("1/");
  const s1 = await readFig(page, "f06Sferiche", { w: "S" }, 1, { r: 1 });
  expect(s1).toMatch(/ampiezza × 1(?![\/,\d])/); expect(s1).not.toContain("1/");
  // dipole: I ∝ sin²θ, P ∝ ω⁴
  expect(await readFig(page, "f06Dipolo", null, 2, { th: 30 })).toContain("sin²θ = 0,25");
  expect(await readFig(page, "f06Dipolo", null, 2, { th: 0 })).toMatch(/sin²θ = 0(?![,\d])/);
  expect(await readFig(page, "f06Dipolo", null, 3, { w: 0.5 })).toContain("potenza × ≈ 0,06");
  expect(await readFig(page, "f06Dipolo", null, 3, { w: 2 })).toContain("potenza × 16");
  expect(errors).toEqual([]);
});

// Task 3 of f01-f02: the five figures of chapter f01 and their scene blocks.
const F01 = ["f01Campi", "f01Lorentz", "f01Linee", "f01Flusso", "f01Circuitazione"];
// section of each scene block (0 = first section), by id or by id/variant (f01Campi: g in §1, E in §2)
const F01_SEC = { "f01Campi/G": 0, "f01Campi/E": 1, f01Lorentz: 3, f01Linee: 4, f01Flusso: 5, f01Circuitazione: 6 };

test("f01 figures exist", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  for (const [id, ns] of await stepCounts(page, F01)) {
    expect(ns, id).not.toBe("missing");
    for (const n of ns) { expect(n, id).toBeGreaterThanOrEqual(3); expect(n, id).toBeLessThanOrEqual(5); }
  }
  expect(await page.evaluate(() => __qz.FIGURES.f01Campi.vars[0][2].map(o => o[0]))).toEqual(["G", "E"]);
  expect(await page.evaluate(() => __qz.FIGURES.f01Lorentz.vars.map(([k, , o]) => k + ":" + o.map(e => e[0]).join(" ")))).toEqual(["v:+x -x +y -y +z -z", "B:+x -x +y -y +z -z"]);
  expect(await page.evaluate(() => __qz.FIGURES.f01Lorentz.def)).toEqual({ v: "+x", B: "+y" });
  // registered first, before the f03 figures
  expect(await page.evaluate(() => Object.keys(__qz.FIGURES).slice(0, 5))).toEqual(F01);
  // one scene block per figure (per variant for f01Campi), each in its section
  const bad = await page.evaluate(([ids, SEC]) => {
    const c = __qz.CO_BY.f01, out = [], seen = {};
    const heads = c.body.flatMap((b, k) => (b[0] === "h" ? [k] : []));
    for (const id of ids) if (!c.scenes.includes(id)) out.push("not in scenes " + id);
    c.body.forEach((b, k) => {
      if (b[0] !== "scene") return;
      const id = b[1], f = __qz.FIGURES[id];
      if (!f) { out.push("unknown figure " + id); return; }
      const v = id === "f01Campi" ? f.vars[0][0] : null;
      const key = v ? `${id}/${(b[3] && b[3][v]) || f.def[v]}` : id;
      seen[key] = (seen[key] || 0) + 1;
      __qz.openFigure(id, 0, { opt: b[3] || undefined, step: -1, hl: [], note: "" });
      const n = __qz.FG.fg.steps.length; __qz.figClose();
      if (!(b[2] >= 0 && b[2] < n)) out.push("step " + key + "#" + b[2]);
      if (/[$<|]/.test(b[4])) out.push("caption with markup " + key);
      if (!/slide 1 pp?\. \d/.test(b[4])) out.push("caption without slide page " + key);
      const sec = heads.filter(h => h < k).length - 1;
      if (sec !== SEC[key]) out.push(`${key} in section ${sec + 1}`);
    });
    for (const key of Object.keys(SEC)) if (seen[key] !== 1) out.push(`${seen[key] || 0} blocks for ${key}`);
    return out;
  }, [F01, F01_SEC]);
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test("f01 figures: printed values follow the slides", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  // g(h) = GM_T/(R + h)², M_T = 5,97 × 10²⁴ kg, R = 6,37 × 10⁶ m (slider h in units of R)
  for (const step of [0, 1]) {
    expect(await readFig(page, "f01Campi", { c: "G" }, step, { h: 0 })).toContain("g = 9,8 m/s²");
    expect(await readFig(page, "f01Campi", { c: "G" }, step, { h: 1 })).toContain("g = 2,45 m/s²");
  }
  // E of a point charge: out of Q > 0, into Q < 0; F = qE along E for q > 0, opposite for q < 0
  expect(await readFig(page, "f01Campi", { c: "E" }, 0, { Q: 1 })).toContain("E esce da Q");
  expect(await readFig(page, "f01Campi", { c: "E" }, 0, { Q: -1 })).toContain("E entra in Q");
  const qe = (Q, q) => readFig(page, "f01Campi", { c: "E" }, 2, { Q, q });
  expect(await qe(1, 1)).toContain("F nel verso di E"); expect(await qe(1, 1)).toContain("repulsione");
  expect(await qe(1, -1)).toContain("F opposta a E"); expect(await qe(1, -1)).toContain("attrazione");
  expect(await qe(-1, -1)).toContain("repulsione"); expect(await qe(-1, 1)).toContain("attrazione");
  // F = q v × B: v and B are option groups, q the ±1 slider
  const lor = (v, B, q) => readFig(page, "f01Lorentz", { v, B }, 1, { q });
  expect(await lor("+x", "+y", 1)).toContain("F lungo +z");
  expect(await lor("+x", "+y", -1)).toContain("F lungo −z");
  expect(await lor("+x", "+x", 1)).toContain("F = 0");
  expect(await lor("+x", "-x", 1)).toContain("F = 0");
  expect(await lor("+y", "+z", 1)).toContain("F lungo +x");
  expect(await lor("+z", "+x", 1)).toContain("F lungo +y");
  expect(await lor("+y", "+x", 1)).toContain("F lungo −z");
  expect(await lor("-z", "-y", -1)).toContain("F lungo +x");
  // flux through a closed curve: source > 0, sink < 0, uniform = 0, charge outside = 0
  const flu = async f => readFig(page, "f01Flusso", { f }, (await nSteps(page, "f01Flusso", { f })) - 1, {});
  const S = await flu("S"), P = await flu("P"), U = await flu("U"), O = await flu("F");
  expect(S).toContain("> 0"); expect(S).not.toContain("< 0");
  expect(P).toContain("< 0"); expect(P).not.toContain("> 0");
  for (const t of [U, O]) { expect(t).toContain("Φ = 0"); expect(t).not.toContain("> 0"); expect(t).not.toContain("< 0"); }
  // the source gives the same flux for any curve around it
  const n1 = (await nSteps(page, "f01Flusso", { f: "S" })) - 1;
  const fa = await readFig(page, "f01Flusso", { f: "S" }, n1, { a: 0.8 }), fb = await readFig(page, "f01Flusso", { f: "S" }, n1, { a: 1.3 });
  expect(fa).toContain("Φ = 6,28 > 0"); expect(fb).toContain("Φ = 6,28 > 0");
  // circulation: the vortex turns anticlockwise; the sign follows the direction of travel
  const cir = async (f, d) => readFig(page, "f01Circuitazione", { f }, (await nSteps(page, "f01Circuitazione", { f })) - 1, { d });
  const ca = await cir("V", 1), co = await cir("V", -1);
  expect(ca).toContain("Γ = 7,85 > 0"); expect(ca).not.toContain("< 0");
  expect(co).toContain("Γ = −7,85 < 0"); expect(co).not.toContain("> 0");
  for (const d of [1, -1]) { const t = await cir("U", d); expect(t).toContain("Γ = 0"); expect(t).not.toContain("> 0"); expect(t).not.toContain("< 0"); }
  expect(errors).toEqual([]);
});

// Task 4 of f01-f02: the six figures of chapter f02 and their scene blocks.
const F02 = ["f02Prodotti", "f02Gradiente", "f02Paletta", "f02Cubetto", "f02Stokes", "f02Percorsi"];
// section of each scene block (0 = first section), by id or by id/variant (f02Stokes: the square in §7, the surface by «Additività» in §8)
const F02_SEC = { f02Prodotti: 0, f02Gradiente: 2, f02Paletta: 3, f02Cubetto: 5, "f02Stokes/Q": 6, "f02Stokes/T": 7, f02Percorsi: 7 };
const F02_VARS = { f02Prodotti: "o:ab ba", f02Paletta: "c:1 2 3 4", f02Cubetto: "e:1 2", f02Stokes: "v:Q T", f02Percorsi: "c:C N" };
/** A printed number not followed by more digits: «= 0» must not pass for «= 0,5» (a comma before a space is punctuation). */
const exact = (pre, x) => new RegExp(pre.replace(/[()|·×∮∫∇]/g, m => "\\" + m) + " = " + x + "(?!\\d|,\\d)");

test("f02 figures exist", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  for (const [id, ns] of await stepCounts(page, F02)) {
    expect(ns, id).not.toBe("missing");
    for (const n of ns) { expect(n, id).toBeGreaterThanOrEqual(3); expect(n, id).toBeLessThanOrEqual(5); }
  }
  for (const [id, s] of Object.entries(F02_VARS))
    expect(await page.evaluate(id => __qz.FIGURES[id].vars.map(([k, , o]) => k + ":" + o.map(e => e[0]).join(" ")).join(), id), id).toEqual(s);
  // registered right after the f01 figures
  expect(await page.evaluate(() => Object.keys(__qz.FIGURES).slice(5, 11))).toEqual(F02);
  const bad = await page.evaluate(([ids, SEC]) => {
    const c = __qz.CO_BY.f02, out = [], seen = {};
    const heads = c.body.flatMap((b, k) => (b[0] === "h" ? [k] : []));
    for (const id of ids) if (!c.scenes.includes(id)) out.push("not in scenes " + id);
    c.body.forEach((b, k) => {
      if (b[0] !== "scene") return;
      const id = b[1], f = __qz.FIGURES[id];
      if (!f) { out.push("unknown figure " + id); return; }
      const v = id === "f02Stokes" ? f.vars[0][0] : null;
      const key = v ? `${id}/${(b[3] && b[3][v]) || f.def[v]}` : id;
      seen[key] = (seen[key] || 0) + 1;
      __qz.openFigure(id, 0, { opt: b[3] || undefined, step: -1, hl: [], note: "" });
      const n = __qz.FG.fg.steps.length; __qz.figClose();
      if (!(b[2] >= 0 && b[2] < n)) out.push("step " + key + "#" + b[2]);
      if (/[$<|]/.test(b[4])) out.push("caption with markup " + key);
      if (!/slide 2 pp?\. \d/.test(b[4])) out.push("caption without slide page " + key);
      const sec = heads.filter(h => h < k).length - 1;
      if (sec !== SEC[key]) out.push(`${key} in section ${sec + 1}`);
    });
    for (const key of Object.keys(SEC)) if (seen[key] !== 1) out.push(`${seen[key] || 0} blocks for ${key}`);
    return out;
  }, [F02, F02_SEC]);
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test("f02 figures: printed values follow the slides", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  // products, |a| = |b| = 1: a · b = cos θ, |a × b| = sin θ; swapping the factors flips the cross product only
  expect(await readFig(page, "f02Prodotti", null, 0, { th: 90 })).toMatch(exact("a · b", 0));
  expect(await readFig(page, "f02Prodotti", null, 0, { th: 60 })).toMatch(exact("a · b", "0,5"));
  expect(await readFig(page, "f02Prodotti", null, 0, { th: 120 })).toMatch(exact("a · b", "−0,5"));
  expect(await readFig(page, "f02Prodotti", null, 1, { th: 0 })).toMatch(exact("a × b", 0));
  expect(await readFig(page, "f02Prodotti", null, 1, { th: 90 })).toMatch(exact("|a × b|", 1));
  const ab = await readFig(page, "f02Prodotti", { o: "ab" }, 2, { th: 60 }), ba = await readFig(page, "f02Prodotti", { o: "ba" }, 2, { th: 60 });
  expect(ab).toContain("a × b uscente"); expect(ab).not.toContain("entrante");
  expect(ba).toContain("b × a entrante"); expect(ba).not.toContain("uscente");
  for (const t of [ab, ba]) expect(t).toMatch(exact("a · b", "0,5"));
  // gradient of T = x² + y² at P = (1, 1) (default; steps 3-4 move only ΔR), ΔR of length 0,5: ΔT = ∇T · ΔR + |ΔR|²
  const gr = await readFig(page, "f02Gradiente", null, 2, { phi: 45, L: 0.5 });
  expect(gr).toMatch(exact("∇T · ΔR", "1,41")); expect(gr).toMatch(exact("ΔT", "1,66"));
  expect(await readFig(page, "f02Gradiente", null, 3, { phi: 135, L: 0.5 })).toMatch(exact("∇T · ΔR", 0));
  expect(await readFig(page, "f02Gradiente", null, 1, { x: 1, y: 1 })).toContain("∇T = (2; 2)");
  // the four fields of slide 2 pp. 16–20 (Review Focus 2), paddle wheel at (d; 0)
  const pal = (c, step, d) => readFig(page, "f02Paletta", { c }, step, { d });
  expect(await pal("1", 1, 1)).toMatch(exact("rotore", 2));
  expect(await pal("1", 1, 2)).toMatch(exact("rotore", 2));
  expect(await pal("2", 1, 1)).toMatch(exact("rotore", "−1"));
  expect(await pal("2", 1, 0.5)).toMatch(exact("rotore", "−8"));
  for (const d of [0.5, 1.5]) {
    const t = await pal("3", 2, d);
    expect(t).toMatch(exact("rotore", 0)); expect(t).toContain("circuitazione = 2π");
  }
  expect(await pal("4", 1, 1)).toMatch(exact("rotore", "−1"));
  expect(await pal("4", 1, 2)).toMatch(exact("rotore", "−1"));
  expect(await pal("1", 2, 1)).toContain("circuitazione = 2π");
  expect(await pal("4", 2, 1)).toContain("circuitazione = −π");
  // divergence on the cube: example 1 → 7, example 2 → 6x + 4
  const cub = async (e, x, y) => readFig(page, "f02Cubetto", { e }, (await nSteps(page, "f02Cubetto", { e })) - 1, { x, y });
  expect(await cub("1", 1, 1)).toMatch(exact("div", 7));
  expect(await cub("1", -1, 0)).toMatch(exact("div", 7));
  expect(await cub("2", 1, 1)).toMatch(exact("div", 10));
  expect(await cub("2", 0, 1)).toMatch(exact("div", 4));
  expect(await readFig(page, "f02Cubetto", { e: "2" }, 0, { x: 1, y: 1 })).toContain("1 e 2: 6");
  // Stokes: square in C = (−y, x, 0), circulation = curl × area
  expect(await readFig(page, "f02Stokes", { v: "Q" }, 2, { x: 1, y: 0.5, D: 1 })).toMatch(exact("∮ C · ds", 2));
  expect(await readFig(page, "f02Stokes", { v: "Q" }, 2, { x: 1, y: 0.5, D: 0.5 })).toMatch(exact("∮ C · ds", "0,5"));
  for (const n of [1, 3]) expect(await readFig(page, "f02Stokes", { v: "T" }, 2, { n })).toMatch(exact("∮ bordo", 6));
  // paths from 1 to 2: equal for the conservative field, different for the other one
  const ints = t => [/∫ lungo a = (−?[\d,]+)/.exec(t)[1], /∫ lungo b = (−?[\d,]+)/.exec(t)[1]];
  const pc = ints(await readFig(page, "f02Percorsi", { c: "C" }, 1, { h: 1 })), pn = ints(await readFig(page, "f02Percorsi", { c: "N" }, 1, { h: 1 }));
  expect(pc).toEqual(["0,5", "0,5"]);
  expect(pn).toEqual(["3", "−1"]);
  expect(ints(await readFig(page, "f02Percorsi", { c: "C" }, 1, { h: 2 }))).toEqual(["0,5", "0,5"]);
  expect(ints(await readFig(page, "f02Percorsi", { c: "N" }, 1, { h: 0 }))).toEqual(["−1", "−1"]);
  expect(await readFig(page, "f02Percorsi", { c: "N" }, 1, { h: 0 })).toContain("a e b coincidono");
  expect(await readFig(page, "f02Percorsi", { c: "N" }, 1, { h: 0 })).not.toContain("non dipende");
  expect(await readFig(page, "f02Percorsi", { c: "N" }, 2, { h: 1 })).toMatch(exact("∫ a − ∫ b", 4));
  expect(await readFig(page, "f02Percorsi", { c: "C" }, 2, { h: 1 })).toMatch(exact("∫ a − ∫ b", 0));
  expect(errors).toEqual([]);
});

// Every Fisica 2 SCLINK opens an existing figure, a valid variant and step, with its note; every verified F1-F9
// quiz is either linked or listed in SCTODO (Reti's own check is in scenes.spec.js).
test("Fisica 2 SCLINK targets are valid", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  const errors = await openFisica2(page);
  const bad = await page.evaluate(() => {
    const out = [];
    for (const [n, l] of Object.entries(__qz.SCLINK)) {
      const q = __qz.BY[n];
      if (!q) { out.push(n + " quiz missing"); continue; }
      if (q.dup) out.push(n + " is a dup");
      const fig = __qz.FIGURES[l.id];
      if (!fig) { out.push(n + " figure missing " + l.id); continue; }
      for (const [k, v] of Object.entries(l.opt || {})) {
        const vr = (fig.vars || []).find(x => x[0] === k);
        if (!vr || !vr[2].some(o => o[0] === v)) out.push(`${n} opt ${k}=${v}`);
      }
      if (!l.note || l.note.includes(":")) out.push(n + " note empty or with a colon");
      __qz.openFigure(l.id, l.step, l);
      const len = __qz.FG.fg.steps.length;
      if (!(Number.isInteger(l.step) && l.step >= 0 && l.step < len)) out.push(`${n} step ${l.step} of ${len}`);
      else if (!document.querySelector("#figCap .scnote")) out.push(n + " note not shown");
      __qz.figClose();
    }
    const todo = Object.values(__qz.SCTODO).flatMap(o => Object.values(o).flat());
    todo.filter(n => __qz.SCLINK[n]).forEach(n => out.push(n + " both SCLINK and SCTODO"));
    __qz.QUIZ.filter(q => ["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9"].includes(q.t) && q.v === 0 && !q.dup && !__qz.SCLINK[q.n] && !todo.includes(q.n))
      .forEach(q => out.push(q.n + " neither SCLINK nor SCTODO"));
    return out;
  });
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

// Screenshots of every step of the f01-f06 figures on the phone, light and dark (SHOTS=1; SHOTS_IDS=a,b limits the figures).
for (const scheme of ["light", "dark"]) test(`figures screenshots (${scheme})`, async ({ page }, info) => {
  test.skip(!process.env.SHOTS || info.project.name !== "phone", "only with SHOTS=1, on the phone");
  const DIR = process.env.SHOTS_DIR || "test-results/shots";
  const errors = await openFisica2(page, { colorScheme: scheme });
  for (const id of process.env.SHOTS_IDS ? process.env.SHOTS_IDS.split(",") : [...F01, ...F02, ...F03, ...F04A, ...F04B, ...F05A, ...F05B, ...F06A, ...F06B]) {
    const opts = await page.evaluate(id => { const v = __qz.FIGURES[id].vars; return v ? v[0][2].map(o => ({ [v[0][0]]: o[0] })) : [null]; }, id);
    for (const opt of opts) {
      await page.evaluate(([id, opt]) => __qz.openFigure(id, 0, opt ? { opt, step: -1, hl: [], note: "" } : null), [id, opt]);
      const n = await page.evaluate(() => __qz.FG.fg.steps.length);
      for (let i = 0; i < n; i++) {
        await page.evaluate(i => __qz.figGo(i), i);
        const tag = `${id}${opt ? "-" + Object.values(opt)[0] : ""}-${i + 1}`;
        await page.screenshot({ path: `${DIR}/fig-${scheme}-${tag}.png` });
      }
      await page.evaluate(() => __qz.figClose());
    }
  }
  // a figure docked in the chapter page
  await page.locator("#coOpen").click();
  await page.locator('[data-co="f03"]').click();
  const block = page.locator(".c-scene").nth(2);
  await block.locator(".c-scbtn").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${DIR}/fig-${scheme}-chapter-button.png` });
  await block.locator(".c-scbtn").click();
  await block.locator("#figSvg").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${DIR}/fig-${scheme}-chapter-docked.png` });
  expect(errors).toEqual([]);
});
