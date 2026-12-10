// Owner of the local data: another account on the same browser must not see (or upload) them.
import { SUBJECTS } from "../../shared/subjects";
import { NAV_TIMEOUT_MS } from "../sw/policy";

export type KV = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** localStorage key of a subject's progress in the web build. */
export const webKey = (id: string): string => `quizWeb.${id}.v1`;

/** Every subject's progress and the personal code. */
export const WEB_KEYS = [...Object.keys(SUBJECTS).map(webKey), "quizWeb.code"];
export const OWNER_KEY = "quizWeb.owner";
/** The random device id of the store (`deviceKey` in src/ui/store.ts, shared with the claude.ai build, so the
 *  literal is checked by a test). Logout and account deletion remove it: the next session gets a new one (S12). */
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
