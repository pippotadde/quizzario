// Content mode: the real course content (content/, a private submodule) when it is checked out,
// else the generic sample (content-sample/). QZ_CONTENT=sample forces the sample.
import { existsSync } from "node:fs";
import { join } from "node:path";

/** True when the sample content is in use. */
export function isSample(root, env = process.env) {
  if (env.QZ_CONTENT === "sample") return true;
  return !existsSync(join(root, "content", "reti", "quiz.json"));
}

/** Absolute path of the content directory in use: `content` or `content-sample`. */
export function contentDir(root, env = process.env) {
  return join(root, isSample(root, env) ? "content-sample" : "content");
}
