// Platform of the web build: progress under quizWeb.<subject>.v1, synced with the Worker API,
// the Mappa as its own page (/mappa) in a sandboxed frame.
import type { Platform } from "./platform";
import { workerRemote } from "./store/worker-remote";
import { webKey } from "./web/owner";
import { showTooLarge } from "./web/report-text";

export function webPlatform(onExpired: () => void): Platform {
  return {
    storageKey: s => webKey(s.id),
    remote: s => workerRemote({ subject: s.id, onExpired, onTooLarge: () => showTooLarge(document) }),
    mappaFrame: f => { f.setAttribute("sandbox", "allow-scripts"); f.src = "/mappa"; },
  };
}
