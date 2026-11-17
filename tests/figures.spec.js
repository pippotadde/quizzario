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
  await expect(block.locator(".c-scbtn")).toContainText("Scena · Figura di prova, passo 2");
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
