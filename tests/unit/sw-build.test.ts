import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { shellFiles, swConfig, swSource } from "../../dev/sw-build.mjs";
import { webPlugin } from "../../dev/vite-web.mjs";

let dir = "";
const put = (rel: string, data: string) => {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), data);
};

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "qz-sw-"));
  put("index.html", "<!doctype html>");
  put("mappa.html", "<!doctype html>mappa");
  put("_headers", "/*");
  put("sw.js", "old");
  put("assets/a-1.js", "console.log(1)");
  put("assets/a-1.js.map", "{}");
  put("fonts/f.woff2", "font");
  put("icons/icon-192.png", "png");
  put("manifest.webmanifest", "{}");
  put("content/reti.aaaa.json", "{}");
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("shellFiles", () => {
  it("lists the shell URL paths, sorted, without headers, the SW, source maps and content", () => {
    expect(shellFiles(dir)).toEqual(["/", "/assets/a-1.js", "/fonts/f.woff2", "/icons/icon-192.png", "/manifest.webmanifest", "/mappa"]);
  });
});

describe("swConfig", () => {
  it("lists the content and gives a 16-hex version", () => {
    const cfg = swConfig(dir);
    expect(cfg.content).toEqual(["/content/reti.aaaa.json"]);
    expect(cfg.shell).toEqual(shellFiles(dir));
    expect(cfg.version).toMatch(/^[0-9a-f]{16}$/);
  });

  it("changes version when a shell file changes under the same name", () => {
    const v = swConfig(dir).version;
    put("fonts/f.woff2", "font2");
    expect(swConfig(dir).version).not.toBe(v);
  });

  it("keeps the version when only the content or the SW change", () => {
    const v = swConfig(dir).version;
    put("content/reti.aaaa.json", '{"x":1}');
    put("sw.js", "new");
    expect(swConfig(dir).version).toBe(v);
  });
});

describe("swSource", () => {
  it("prepends the config to the code", () => {
    const cfg = { version: "0123456789abcdef", shell: ["/"], content: [] };
    const src = swSource(cfg, "X");
    expect(src.startsWith("self.__QZ_SW__=" + JSON.stringify(cfg))).toBe(true);
    expect(src.endsWith("X")).toBe(true);
  });
});

describe("webPlugin sw.js hook", () => {
  // Vite runs closeBundle also after a failed build (in a finally), when the output is already
  // emptied: writing sw.js there would replace the build's own error with "index.html not found".
  const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
  type Hook = (this: unknown, ...args: unknown[]) => unknown;
  const hooks = () => webPlugin(root) as unknown as Record<string, Hook | undefined>;

  it("has no closeBundle hook, so a failed build keeps its own error", () => {
    expect(hooks().closeBundle).toBeUndefined();
  });

  it("writeBundle refuses an output without index.html", async () => {
    const p = hooks();
    p.configResolved?.call({}, { root: dir, build: { outDir: "." } });
    rmSync(join(dir, "index.html"));
    await expect(Promise.resolve(p.writeBundle?.call({}))).rejects.toThrow(/index\.html not found/);
  });
});
