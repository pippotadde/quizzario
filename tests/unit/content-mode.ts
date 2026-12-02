// Content mode of this test run (real content/ or content-sample/), decided by the same helper as Vite.
import { fileURLToPath } from "node:url";
import { isSample } from "../../dev/content-dir.mjs";

/** True when the tests run on content-sample/: tests of real-content facts are skipped. */
export const IS_SAMPLE: boolean = isSample(fileURLToPath(new URL("../..", import.meta.url)));
