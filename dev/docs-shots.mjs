// Regenerates the README screenshots in docs/images/ from the sample content only (never the real content).
// Builds dist/sample, serves it with dev/serve.js (claude.ai stub injected) and takes a quiz and a chapter of
// Fisica 2 on a phone (390x844 at 2x) and a PC (1280x800), light and dark. Fails if a PNG is over 200 KB
// (then switch the screenshot to scale: "css").
// Usage: node dev/docs-shots.mjs   (add --no-build to reuse an existing dist/sample)
// Dev tool only: no build imports this file.
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "docs", "images");
const PORT = "5176";
const BASE = `http://127.0.0.1:${PORT}/`;
const MAX_BYTES = 200 * 1024;

const VIEWPORTS = {
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  desktop: { viewport: { width: 1280, height: 800 } },
};

if (!process.argv.includes("--no-build")) {
  const b = spawnSync("npm", ["run", "build:sample"], { cwd: ROOT, stdio: "inherit" });
  if (b.status !== 0) process.exit(b.status ?? 1);
}

const server = spawn("node", ["dev/serve.js"], { cwd: ROOT, env: { ...process.env, PORT, QZ_DIST: "dist/sample" }, stdio: "inherit" });

/** Waits until the server answers. */
async function ready() {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(BASE)).ok) return; } catch { /* not up yet */ }
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error("dev/serve.js did not start on " + BASE);
}

/** Shows a Fisica 2 sample quiz with formulas, answered with a wrong option and the explanation of every option open. */
async function quiz(page) {
  await page.evaluate(() => {
    const qz = window.__qz;
    const q = qz.QUIZ.find(x => x.q.includes("$") || /<math/.test(x.q)) ?? qz.QUIZ[0];
    qz.start([q, ...qz.QUIZ.filter(x => x !== q).slice(0, 9)], { label: "Quiz a caso" });
    qz.answer(Object.keys(q.o).find(k => k !== q.a));
  });
  await page.locator("#quiz [data-sol]").click();
  await page.locator("#quiz .sols").waitFor();
}

/** Opens the first Fisica 2 sample chapter (formulas rendered as MathML). */
async function course(page) {
  await page.evaluate(() => window.__qz.openCorso(window.__qz.CO_CHAPTERS[0].id));
  await page.locator("#corso").waitFor();
}

const SCREENS = { quiz, course };

let failed = false;
try {
  await ready();
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const [device, opts] of Object.entries(VIEWPORTS)) {
    for (const colorScheme of ["light", "dark"]) {
      for (const [name, go] of Object.entries(SCREENS)) {
        const ctx = await browser.newContext({ ...opts, colorScheme });
        await ctx.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch { /* storage off */ } });
        const page = await ctx.newPage();
        await page.goto(BASE);
        await page.locator("#home").waitFor();
        await go(page);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(300);
        const file = join(OUT, `${name}-${device}-${colorScheme}.png`);
        await page.screenshot({ path: file, scale: "device" });
        const size = statSync(file).size;
        console.log(`${file.slice(ROOT.length)}  ${Math.round(size / 1024)} KB`);
        if (size > MAX_BYTES) { console.error(`  over ${MAX_BYTES / 1024} KB`); failed = true; }
        await ctx.close();
      }
    }
  }
  await browser.close();
} finally {
  server.kill();
}
process.exit(failed ? 1 : 0);
