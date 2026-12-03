// Content of each subject as hashed JSON (dev/content-json.mjs), checked against the bundled content.
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { contentFor } from "../../src/content";
import { SUBJECTS, type SubjectId } from "../../shared/subjects";
import { buildContentJson } from "../../dev/content-json.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const T = 60_000;

describe("content json", () => {
  test("covers every subject", async () => {
    const files = await buildContentJson(ROOT);
    expect(files.map((f) => f.id).sort()).toEqual(Object.keys(SUBJECTS).sort());
  }, T);

  test("JSON equals the bundled content", async () => {
    for (const f of await buildContentJson(ROOT)) {
      expect(JSON.parse(f.json)).toEqual(contentFor(f.id as SubjectId));
    }
  }, T);

  test("file names pass the Worker's pattern", async () => {
    for (const f of await buildContentJson(ROOT)) {
      expect(f.file).toMatch(/^[a-z0-9]+\.[0-9a-f]{12}\.json$/);
      expect(f.file.startsWith(f.id + ".")).toBe(true);
    }
  }, T);

  test("hash is stable", async () => {
    const a = await buildContentJson(ROOT);
    const b = await buildContentJson(ROOT);
    expect(a.map((f) => f.file)).toEqual(b.map((f) => f.file));
  }, T);

  test("fisica2 formulas are MathML", async () => {
    const f = (await buildContentJson(ROOT)).find((x) => x.id === "fisica2");
    expect(f?.json).toContain("<math");
  }, T);
});
