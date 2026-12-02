// Content mode: real content/ when content/reti/quiz.json exists, else content-sample/; QZ_CONTENT=sample forces the sample.
import { afterAll, describe, expect, test } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { contentDir, isSample } from "../../dev/content-dir.mjs";

const roots: string[] = [];
const makeRoot = (withQuiz: boolean) => {
  const root = mkdtempSync(join(tmpdir(), "content-dir-"));
  roots.push(root);
  if (withQuiz) {
    mkdirSync(join(root, "content", "reti"), { recursive: true });
    writeFileSync(join(root, "content", "reti", "quiz.json"), "[]");
  }
  return root;
};
afterAll(() => { for (const r of roots) rmSync(r, { recursive: true, force: true }); });

describe("contentDir / isSample", () => {
  test("no content/reti/quiz.json: the sample", () => {
    const root = makeRoot(false);
    expect(contentDir(root, {})).toBe(join(root, "content-sample"));
    expect(isSample(root, {})).toBe(true);
  });

  test("content/reti/quiz.json present: the real content", () => {
    const root = makeRoot(true);
    expect(contentDir(root, {})).toBe(join(root, "content"));
    expect(isSample(root, {})).toBe(false);
  });

  test("QZ_CONTENT=sample forces the sample", () => {
    const root = makeRoot(true);
    const env = { QZ_CONTENT: "sample" };
    expect(contentDir(root, env)).toBe(join(root, "content-sample"));
    expect(isSample(root, env)).toBe(true);
  });
});
