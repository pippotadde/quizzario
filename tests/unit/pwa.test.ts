import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test, vi } from "vitest";
import { webManifest } from "../../dev/vite-web.mjs";
import { registerSw } from "../../src/web/sw-register";

const iconsDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "web", "icons");

describe("webManifest", () => {
  test("is the expected manifest", () => {
    expect(webManifest()).toEqual({
      name: "Quizzario",
      short_name: "Quizzario",
      description: "Quiz, corso ed esercizi per gli esami di Reti e Fisica 2.",
      lang: "it",
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: "#f3f5f4",
      theme_color: "#0b6e66",
      icons: [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    });
  });
});

describe("icons", () => {
  const sizes: Record<string, number> = { "icon-192.png": 192, "icon-512.png": 512, "maskable-512.png": 512, "apple-touch-icon.png": 180 };
  test("every PNG has the PNG signature and the size of its name", () => {
    const pngs = readdirSync(iconsDir).filter((f) => f.endsWith(".png")).sort();
    expect(pngs).toEqual(Object.keys(sizes).sort());
    for (const f of pngs) {
      const b = readFileSync(join(iconsDir, f));
      expect([...b.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      expect(b.readUInt32BE(16)).toBe(sizes[f]);
      expect(b.readUInt32BE(20)).toBe(sizes[f]);
    }
  });
});

describe("registerSw", () => {
  test("registers /sw.js once with scope /", () => {
    const register = vi.fn(async () => ({}) as ServiceWorkerRegistration);
    registerSw({ serviceWorker: { register } });
    expect(register).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledWith("/sw.js", { scope: "/" });
  });
  test("does nothing without service worker support", () => {
    expect(() => registerSw({})).not.toThrow();
  });
  test("a rejected registration is swallowed", async () => {
    // Vitest fails the run on an unhandled rejection, so settling a few ticks is the check.
    registerSw({ serviceWorker: { register: () => Promise.reject(new Error("blocked")) } });
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
  });
});
