// Account data: upload unsent progress, export it, delete the account (web build only).
import { SUBJECTS, type SubjectId } from "../../shared/subjects";
import type { ApiError, ApiResult } from "./api";
import { DEVICE_KEY, OWNER_KEY, WEB_KEYS, webKey, type KV } from "./owner";

export const DELETE_WORD = "CANCELLA";

type PutProgress = (subject: SubjectId, data: unknown) => Promise<boolean>;

/** Sends the local progress of every subject; true when all arrived or there was nothing to send. */
export async function pushLocal(storage: KV | null, putProgress: PutProgress): Promise<boolean> {
  if (!storage) return true;
  let all = true;
  for (const id of Object.keys(SUBJECTS) as SubjectId[]) {
    const raw = storage.getItem(webKey(id));
    if (raw === null) continue;
    let sent: boolean;
    try { sent = await putProgress(id, JSON.parse(raw)); } catch { sent = false; }
    if (!sent) all = false;
  }
  return all;
}

export interface ExportDeps {
  storage: KV | null;
  putProgress: PutProgress;
  exportRequest: () => Promise<ApiResult<string>>;
  save: (json: string) => void;
}

/** Pushes local answers, then saves the server's export; `complete` is false when some did not arrive. */
export async function exportAccount(d: ExportDeps): Promise<{ ok: true; complete: boolean } | { ok: false; error: ApiError }> {
  const complete = await pushLocal(d.storage, d.putProgress);
  const r = await d.exportRequest();
  if (!r.ok) return { ok: false, error: r.error };
  d.save(r.value);
  return { ok: true, complete };
}

export interface DeleteDeps {
  storage: KV | null;
  deleteRequest: () => Promise<ApiResult<null>>;
  clearCache: () => Promise<void>;
}

/** Deletes the account; only when the server did, the local data and the content cache go too. */
export async function deleteAccount(d: DeleteDeps): Promise<"done" | ApiError> {
  const r = await d.deleteRequest();
  if (!r.ok) return r.error;
  if (d.storage) for (const k of [...WEB_KEYS, OWNER_KEY, DEVICE_KEY]) d.storage.removeItem(k);
  try { await d.clearCache(); } catch { /* best effort */ }
  return "done";
}
