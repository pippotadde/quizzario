// End-to-end step of `npm test`: the full suite on the real content, the smoke suite on the sample
// (a clone without the private content submodule).
import { spawnSync } from "node:child_process";
import { isSample } from "./content-dir.mjs";

const script = isSample(new URL("..", import.meta.url).pathname) ? "test:smoke" : "test:e2e";
console.log(`> npm run ${script}`);
const r = spawnSync("npm", ["run", script], { stdio: "inherit" });
process.exit(r.status ?? 1);
