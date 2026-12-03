// Server of the web end-to-end suite (playwright.web.config.js): the Worker on `wrangler dev`
// with a fresh local D1 (migrations applied) and fixed test secrets, serving dist/web.
import { spawn, spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const worker = fileURLToPath(new URL("../worker", import.meta.url));
const PERSIST = ".wrangler/e2e";

rmSync(new URL("../worker/.wrangler/e2e", import.meta.url), { recursive: true, force: true });

const migrate = spawnSync("npx", ["wrangler", "d1", "migrations", "apply", "quizzario-reti", "--local", "--persist-to", PERSIST], {
  cwd: worker, stdio: "inherit", env: { ...process.env, CI: "1" },
});
if (migrate.status !== 0) process.exit(migrate.status ?? 1);

// The local wrangler binary run by node itself (what `npx wrangler` resolves to): through npx, an
// `sh -c` in between does not pass SIGTERM on and wrangler would outlive this script.
const wranglerBin = fileURLToPath(new URL("../worker/node_modules/wrangler/bin/wrangler.js", import.meta.url));
const child = spawn(process.execPath, [
  wranglerBin, "dev", "--port", "8787", "--persist-to", PERSIST,
  "--var", "INVITE_CODE:e2e-invite-code-0123456789",
  "--var", "HMAC_PEPPER:e2e-pepper-not-a-secret",
  "--show-interactive-dev-session=false",
], { cwd: worker, stdio: "inherit" });

for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => { child.kill(sig); });
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
