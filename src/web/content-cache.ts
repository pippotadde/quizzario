// Drops the service worker's content cache (qz-content); used by logout. Never rejects.
import { CONTENT_CACHE } from "../sw/policy";

export async function clearContentCache(cs: Pick<CacheStorage, "delete"> | undefined = globalThis.caches): Promise<void> {
  if (!cs) return;
  try { await cs.delete(CONTENT_CACHE); } catch { /* best effort */ }
}
