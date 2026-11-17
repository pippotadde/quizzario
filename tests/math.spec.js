// Formulas (Task 3.1): Fisica 2 content is converted from LaTeX to MathML at build time (dev/vite-math.mjs).
// Fisica 2 has no quizzes with formulas yet, so the test converts its own strings in Node with the same
// function and starts a run with them. With SHOTS=1 it also saves screenshots (light, dark, "Lettura facilitata").
const { test, expect } = require("@playwright/test");
const { openSite } = require("./helpers");
const DIR = process.env.SHOTS_DIR || "test-results/shots";

const RAW = [
  {
    q: "Un piano infinito con densità superficiale $\\sigma$ genera un campo $E$. Quanto vale $E$ vicino al piano? $$E = \\frac{\\sigma}{2\\epsilon_0} \\quad\\text{oppure}\\quad E = \\frac{\\sigma}{\\epsilon_0} \\quad\\text{oppure}\\quad E = \\frac{1}{4\\pi\\epsilon_0}\\oint_S \\frac{\\sigma\\,dA}{r^2}$$",
    o: { A: "$\\dfrac{\\sigma}{2\\epsilon_0}$", B: "$\\dfrac{\\sigma}{\\epsilon_0}$", C: "$\\dfrac{2\\sigma}{\\epsilon_0}$, costa 5\\$", D: "Zero" },
    x: { A: "Gauss su un cilindretto: $2EA = \\sigma A/\\epsilon_0$.", B: "Vale per un conduttore.", C: "Troppo grande.", D: "Il campo non è nullo." },
    e: "Per il teorema di Gauss $\\oint \\vec E\\cdot d\\vec A = \\dfrac{Q}{\\epsilon_0}$.",
  },
];

async function openFisica2(page, colorScheme) {
  const errors = await openSite(page, { colorScheme });
  await page.evaluate(() => localStorage.setItem("quizApp.subject", "fisica2"));
  await page.reload();
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  return errors;
}

// Course text goes through the same rendering. Fisica 2 has no course parts yet, so the test chapter is
// registered in the Reti course (part 1): the rendering does not depend on the subject.
test("a course chapter with converted formulas renders math elements", async ({ page }) => {
  const { texToMathml } = await import("../dev/vite-math.mjs");
  const m = s => texToMathml(s);
  const ch = {
    id: "tmath", n: 99, part: 1, t: "Campo " + m("$\\vec E$"), sum: "Gauss e " + m("$\\Phi_E$"), src: "", maps: [], scenes: [],
    body: [
      ["h", "Flusso " + m("$\\Phi$")],
      ["p", "Il campo **vale** " + m("$E = \\frac{\\sigma}{2\\epsilon_0}$") + " vicino al piano."],
      ["f", m("$$\\oint_S \\vec E\\cdot d\\vec A = \\frac{Q}{\\epsilon_0}$$"), "con " + m("$Q$") + " carica interna"],
      ["def", m("$\\epsilon_0$"), "costante dielettrica del vuoto"],
    ],
  };
  const errors = await openSite(page);
  await page.evaluate(ch => { __qz.CO_BY[ch.id] = ch; __qz.openCorso(ch.id); }, ch);
  const art = page.locator("#coBody .co-ch");
  await expect(art.locator("h1 math")).toBeVisible();
  await expect(art.locator(".sub math")).toBeVisible();
  await expect(art.locator("h3 math")).toBeVisible();
  await expect(art.locator("p math mfrac")).toBeVisible();
  await expect(art.locator("p b")).toHaveText("vale");
  await expect(art.locator(".co-f > math")).toBeVisible();
  await expect(art.locator(".co-f small math")).toBeVisible();
  await expect(art.locator(".co-def b math")).toBeVisible();
  await expect(art).not.toContainText("<math");
  await expect(art).not.toContainText("$");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

for (const scheme of ["light", "dark"]) {
  test(`a Fisica 2 quiz with a formula renders math elements (${scheme})`, async ({ page }, info) => {
    test.skip(scheme === "dark" && !process.env.SHOTS, "dark only for screenshots");
    const { texToMathml } = await import("../dev/vite-math.mjs");
    const conv = RAW.map(r => ({ q: texToMathml(r.q), o: Object.fromEntries(Object.entries(r.o).map(([k, v]) => [k, texToMathml(v)])), e: texToMathml(r.e), x: Object.fromEntries(Object.entries(r.x).map(([k, v]) => [k, texToMathml(v)])) }));
    const errors = await openFisica2(page, scheme);
    await page.evaluate(conv => {
      const qs = conv.map((c, i) => ({ n: 9101 + i, t: "F3", q: c.q, o: c.o, a: "A", v: 0, c: "", e: c.e, dup: null, sim: 0, x: c.x, mp: "" }));
      qs.forEach(q => { __qz.BY[q.n] = q; });
      __qz.start(qs, { label: "Formule" });
    }, conv);
    const qtext = page.locator("#qtext"), choices = page.locator("#qchoices");
    await expect(qtext.locator("math").first()).toBeVisible();
    expect(await qtext.locator("math").count()).toBe(4);
    await expect(qtext.locator("math mfrac").first()).toBeVisible();
    for (const k of ["A", "B", "C"]) await expect(choices.locator(`[data-k="${k}"] math`)).toBeVisible();
    await expect(qtext).not.toContainText("$");
    await expect(qtext).not.toContainText("\\frac");
    await expect(choices.locator('[data-k="C"]')).toContainText("costa 5$");
    await expect(choices.locator('[data-k="D"]')).toContainText("Zero");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    const tag = `${info.project.name}-${scheme}`;
    if (process.env.SHOTS) await page.screenshot({ path: `${DIR}/${tag}-math-1-domanda.png`, fullPage: true });
    // the explanation after answering
    await choices.locator('[data-k="A"]').click();
    await page.locator("#qafter [data-sol]").click();
    await expect(page.locator("#qafter .expl math").first()).toBeVisible();
    await expect(page.locator("#qafter .wy math").first()).toBeVisible();
    await expect(page.locator("#qafter")).not.toContainText("$");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    if (process.env.SHOTS) {
      await page.screenshot({ path: `${DIR}/${tag}-math-2-spiegazione.png`, fullPage: true });
      await page.evaluate(() => { __qz.setPref({ easy: true }); document.dispatchEvent(new Event("themesync")); });
      await page.screenshot({ path: `${DIR}/${tag}-math-3-lettura-facilitata.png`, fullPage: true });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    }
    expect(errors).toEqual([]);
  });
}
