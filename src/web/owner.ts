// Owner of the local data: another account on the same browser must not see (or upload) them.
import { SUBJECTS } from "../../shared/subjects";
import { NAV_TIMEOUT_MS } from "../sw/policy";

export type KV = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** localStorage key of a subject's progress in the web build. */
export const webKey = (id: string): string => `quizWeb.${id}.v1`;

/** Mark of a subject whose local copy already holds the server copy (src/web/device.ts). */
export const syncedKey = (id: string): string => `quizWeb.${id}.synced`;

/** Every subject's progress and its mark, and the personal code. */
export const WEB_KEYS = [...Object.keys(SUBJECTS).flatMap(id => [webKey(id), syncedKey(id)]), "quizWeb.code"];
export const OWNER_KEY = "quizWeb.owner";
/** The device id of the store (`deviceKey` in src/ui/store.ts, shared with the claude.ai build, so the literal is
 *  checked by a test). The web build writes it at every start (src/web/device.ts); logout and account deletion
 *  remove it (S12). */
export const DEVICE_KEY = "quizReti.device";

/** Called right after sign-in, before anything is saved locally for the account: data without an owner
 *  (left behind by an interrupted logout or deletion) are treated like another account's. */
export function checkOwner(storage: KV | null, createdAt: number): void {
  if (!storage) return;
  const owner = storage.getItem(OWNER_KEY);
  if (owner !== String(createdAt)) for (const k of WEB_KEYS) storage.removeItem(k);
  storage.setItem(OWNER_KEY, String(createdAt));
}

/** The owner's creation time saved by a previous sign-in, or null (no storage, no key, not a positive integer). */
export function offlineOwner(storage: KV | null): number | null {
  const v = storage?.getItem(OWNER_KEY) ?? null;
  return v !== null && /^[1-9][0-9]*$/.test(v) ? Number(v) : null;
}

/** Time limit of /api/me at start: with an offline owner a slow network starts offline, as the service
 *  worker does with the page after NAV_TIMEOUT_MS; without one there is no limit (nothing to start). */
export function meLimit(storage: KV | null): number | undefined {
  return offlineOwner(storage) === null ? undefined : NAV_TIMEOUT_MS;
}
