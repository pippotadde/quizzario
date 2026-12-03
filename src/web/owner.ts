// Owner of the local data: another account on the same browser must not see (or upload) them.
export type KV = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const WEB_KEYS = ["quizWeb.reti.v1", "quizWeb.fisica2.v1", "quizWeb.code"];
export const OWNER_KEY = "quizWeb.owner";

export function checkOwner(storage: KV | null, createdAt: number): void {
  if (!storage) return;
  const owner = storage.getItem(OWNER_KEY);
  if (owner !== null && owner !== String(createdAt)) for (const k of WEB_KEYS) storage.removeItem(k);
  storage.setItem(OWNER_KEY, String(createdAt));
}
