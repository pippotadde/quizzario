// Device id of the web build (B19). Each id adds its own answer counters to the saved progress, and the CRDT never
// removes them, so a new id at every sign-in would grow the progress until the server's size cap. Here the same
// browser and the same account always get the same id: an HMAC of the account's creation time, keyed with a random
// secret of the browser. The secret never leaves the browser and stays after logout and account deletion (it says
// nothing by itself), so the server cannot tell that two accounts used the same browser (S12).
//
// Reusing an id is safe only when the local copy already holds the server's counters for it: a counter restarted
// from 0 would lose answers in the max-merge. So the first start of a subject after a sign-in merges the server copy
// into the local one before the app runs; until that succeeds the start gets a fresh random id, as before.
import { mergeState, migrate } from "../../shared/state";
import type { SubjectId } from "../../shared/subjects";
import { randomId } from "../store/store";
import { NAV_TIMEOUT_MS } from "../sw/policy";
import type { ApiResult } from "./api";
import { DEVICE_KEY, syncedKey, webKey, type KV } from "./owner";

/** The browser secret: kept across logout and account deletion, never sent. */
export const SECRET_KEY = "quizApp.browser";
const SECRET_RE = /^[0-9a-f]{32}$/;

function newSecret(): string {
  const b = new Uint8Array(16); crypto.getRandomValues(b);
  return Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
}

/** The device id of an account (its creation time) on the browser with `secret`: 9 characters, like randomId(). */
export async function deviceFor(secret: string, createdAt: number): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode("device:" + createdAt)));
  return Array.from(mac.slice(0, 9), x => (x % 36).toString(36)).join("");
}

export interface DeviceDeps {
  storage: KV | null;
  /** The signed-in account's creation time. */
  createdAt: number;
  subject: SubjectId;
  getProgress: (subject: SubjectId) => Promise<ApiResult<unknown>>;
  /** Longest wait for the server copy; after it the start gets a random id. Default NAV_TIMEOUT_MS, the limit of
   *  /api/me: this call blocks the boot, so on a half-working connection it must not hang. */
  limitMs?: number;
  randomId?: () => string;
}

/** Writes the device id of this start under DEVICE_KEY, before the store loads, and returns it.
 *  null: it could not be written, so the store makes a random id of its own. */
export async function chooseDevice(d: DeviceDeps): Promise<string | null> {
  const s = d.storage;
  if (!s) return null;
  try {
    let secret = s.getItem(SECRET_KEY);
    if (secret === null || !SECRET_RE.test(secret)) { secret = newSecret(); s.setItem(SECRET_KEY, secret); }
    if (s.getItem(syncedKey(d.subject)) === null) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const late = new Promise<ApiResult<unknown>>(resolve => {
        timer = setTimeout(() => resolve({ ok: false, error: "network" }), d.limitMs ?? NAV_TIMEOUT_MS);
      });
      const r = await Promise.race([d.getProgress(d.subject), late]).finally(() => clearTimeout(timer));
      if (r.ok) {
        let local: unknown = null;
        try { local = JSON.parse(s.getItem(webKey(d.subject)) || "null"); } catch (e) { /* unreadable: the store reads it as empty too */ }
        s.setItem(webKey(d.subject), JSON.stringify(mergeState(migrate(local), migrate(r.value))));
        s.setItem(syncedKey(d.subject), "1");
      }
    }
    const id = s.getItem(syncedKey(d.subject)) === null ? (d.randomId ?? randomId)() : await deviceFor(secret, d.createdAt);
    s.setItem(DEVICE_KEY, id);
    return id;
  } catch (e) {
    // Storage full or blocked: never leave an old id behind for a copy that may lack the server's counters.
    try { s.removeItem(DEVICE_KEY); } catch (e2) { /* the store cannot read it either */ }
    return null;
  }
}
