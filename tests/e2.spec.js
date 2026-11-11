// Step E2: data written by the real published sites (version 42, state v1; version 45, state v2)
// opened with the current site: nothing is lost, locally or in the synced copy.
// Fixtures = localStorage captured after answering quizzes, saving two quizzes, changing a preference.
const { test, expect } = require("@playwright/test");
const { blockFonts, collectErrors } = require("./helpers");
const DOC = "claudeStub:data/users/dev-user/quizRetiProgress";

// The same summary from a v1 or a v2 state: per-quiz totals and last result, sessions, saved, prefs.
function summary(S) {
  const h = {};
  for (const [n, e] of Object.entries(S.h)) {
    if (e.n) { const t = Object.values(e.n).reduce((a, c) => ({ ok: a.ok + c.ok, ko: a.ko + c.ko }), { ok: 0, ko: 0 }); h[n] = { ...t, last: e.last.r }; }
    else h[n] = { ok: e.ok, ko: e.ko, last: e.last };
  }
  const ss = Array.isArray(S.sessions) ? S.sessions : Object.values(S.sessions);
  const sessions = ss.map(s => [s.label, s.n, s.g, s.w, s.b, s.pts]).sort();
  const saved = Object.keys(S.sv).filter(n => S.sv[n].on).sort();
  const P = S.prefs || S;
  return { h, sessions, saved, prefs: { count: P.count, onlyVer: P.onlyVer, keepSim: P.keepSim, theme: P.theme } };
}

for (const v of ["v42", "v45"]) {
  test(`E2: progress saved by site ${v} opens with no loss`, async ({ page }) => {
    const ls = require(`./fixtures/e2-${v}.json`).localStorage;
    const old = summary(JSON.parse(ls["quizReti.v1"]));
    expect(Object.keys(old.h).length).toBe(20);
    await blockFonts(page);
    await page.addInitScript(ls => { if (!sessionStorage.getItem("__seeded")) { for (const [k, x] of Object.entries(ls)) localStorage.setItem(k, x); sessionStorage.setItem("__seeded", "1"); } }, ls);
    const errors = collectErrors(page);
    await page.goto("/");
    await expect(page.locator("#home")).toBeVisible();
    const now = await page.evaluate(() => JSON.parse(JSON.stringify(__qz.S)));
    expect(now.ver).toBe(2);
    expect(summary(now)).toEqual(old);
    // the synced copy still holds the same progress (a v1 copy with equal content is rewritten
    // only at the next change: the conversion is deterministic on every device)
    const remote = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), DOC);
    expect(summary(await remote())).toEqual(old);
    // one change: the copy is written as v2 with everything in it
    const extra = await page.evaluate(() => { const n = __qz.QUIZ.find(q => !__qz.S.h[q.n] && !(__qz.S.sv[q.n] || {}).on).n; __qz.markSaved(n, true); return String(n); });
    old.saved = [...old.saved, extra].sort();
    await page.waitForFunction(([k, n]) => { const d = JSON.parse(localStorage.getItem(k) || "null"); return d && d.ver === 2 && d.sv[n]; }, [DOC, extra]);
    expect(summary(await remote())).toEqual(old);
    // and after a reload nothing changes
    await page.reload();
    await expect(page.locator("#home")).toBeVisible();
    expect(summary(await page.evaluate(() => JSON.parse(JSON.stringify(__qz.S))))).toEqual(old);
    expect(errors).toEqual([]);
  });
}
