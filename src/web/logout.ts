// Logout: upload unsent progress, end the session, then (only on success) clear the local data.
import { SUBJECTS, type SubjectId } from "../../shared/subjects";
import type { ApiError, ApiResult } from "./api";
import { OWNER_KEY, WEB_KEYS, webKey, type KV } from "./owner";

export interface LogoutDeps {
  storage: KV | null;
  putProgress: (subject: SubjectId, data: unknown) => Promise<boolean>;
  logoutRequest: () => Promise<ApiResult<null>>;
  confirmUnsent: () => Promise<boolean>;
  clearCache: () => Promise<void>;
}

export async function logout(d: LogoutDeps): Promise<"done" | "cancelled" | ApiError> {
  if (d.storage) {
    let unsent = false;
    for (const id of Object.keys(SUBJECTS) as SubjectId[]) {
      const raw = d.storage.getItem(webKey(id));
      if (raw === null) continue;
      let sent: boolean;
      try { sent = await d.putProgress(id, JSON.parse(raw)); } catch { sent = false; }
      if (!sent) unsent = true;
    }
    // One question for all the subjects that failed.
    if (unsent && !(await d.confirmUnsent())) return "cancelled";
  }
  const r = await d.logoutRequest();
  if (!r.ok) return r.error;
  if (d.storage) for (const k of [...WEB_KEYS, OWNER_KEY]) d.storage.removeItem(k);
  try { await d.clearCache(); } catch { /* best effort */ }
  return "done";
}
