// Renders src/web/icons/icon.svg into the PNG icons of the web app (run by hand, the PNGs are committed):
//   node dev/icons.mjs
// Rounded variants (22% radius) for the "any" icons, full square for the maskable one.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "web", "icons");
const svg = readFileSync(join(dir, "icon.svg"), "utf8");

const OUTPUTS = [
  { file: "icon-192.png", size: 192, rounded: true },
  { file: "icon-512.png", size: 512, rounded: true },
  { file: "maskable-512.png", size: 512, rounded: false },
  { file: "apple-touch-icon.png", size: 180, rounded: true },
];

const browser = await chromium.launch();
try {
  for (const { file, size, rounded } of OUTPUTS) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    const radius = rounded ? `${size * 0.22}px` : "0";
    await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">
<div style="width:${size}px;height:${size}px;border-radius:${radius};overflow:hidden">${svg.replace(/width="512" height="512"/, `width="${size}" height="${size}"`)}</div></body></html>`);
    writeFileSync(join(dir, file), await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } }));
    await page.close();
  }
} finally {
  await browser.close();
}
