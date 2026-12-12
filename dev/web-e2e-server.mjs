// Server of the web end-to-end suite (playwright.web.config.js): the Worker on `wrangler dev`
// with a fresh local D1 (migrations applied) and fixed test secrets, serving dist/web.
import { spawn, spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { e2eWranglerConfig } from "./e2e-wrangler.mjs";

const worker = fileURLToPath(new URL("../worker", import.meta.url));
const PERSIST = ".wrangler/e2e";
// Next to wrangler.jsonc, so its relative paths stay right; git-ignored. Only the per-IP API limit differs.
const CONFIG = "wrangler.e2e.jsonc";

rmSync(new URL("../worker/.wrangler/e2e", import.meta.url), { recursive: true, force: true });
writeFileSync(new URL("../worker/" + CONFIG, import.meta.url), e2eWranglerConfig(readFileSync(new URL("../worker/wrangler.jsonc", import.meta.url), "utf8")));

const migrate = spawnSync("npx", ["wrangler", "d1", "migrations", "apply", "quizzario", "--local", "--config", CONFIG, "--persist-to", PERSIST], {
  cwd: worker, stdio: "inherit", env: { ...process.env, CI: "1" },
});
if (migrate.status !== 0) process.exit(migrate.status ?? 1);

// The local wrangler binary run by node itself (what `npx wrangler` resolves to): through npx, an
// `sh -c` in between does not pass SIGTERM on and wrangler would outlive this script.
const wranglerBin = fileURLToPath(new URL("../worker/node_modules/wrangler/bin/wrangler.js", import.meta.url));
const child = spawn(process.execPath, [
  wranglerBin, "dev", "--config", CONFIG, "--port", "8787", "--persist-to", PERSIST,
  "--var", "INVITE_CODE:e2e-invite-code-0123456789",
  "--var", "HMAC_PEPPER:e2e-pepper-not-a-secret",
  "--show-interactive-dev-session=false",
], { cwd: worker, stdio: "inherit" });

for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => { child.kill(sig); });
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
