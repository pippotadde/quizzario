import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { shellFiles, swConfig, swSource } from "../../dev/sw-build.mjs";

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
