// Logout: upload unsent progress, end the session, then (only on success) clear the local data.
import type { SubjectId } from "../../shared/subjects";
import type { ApiError, ApiResult } from "./api";
import { DEVICE_KEY, OWNER_KEY, WEB_KEYS, type KV } from "./owner";
import { pushLocal } from "./account";

export interface LogoutDeps {
  storage: KV | null;
  putProgress: (subject: SubjectId, data: unknown) => Promise<boolean>;
  logoutRequest: () => Promise<ApiResult<null>>;
  confirmUnsent: () => Promise<boolean>;
  clearCache: () => Promise<void>;
}

export async function logout(d: LogoutDeps): Promise<"done" | "cancelled" | ApiError> {
  // One question for all the subjects that failed.
  if (!(await pushLocal(d.storage, d.putProgress)) && !(await d.confirmUnsent())) return "cancelled";
  const r = await d.logoutRequest();
  if (!r.ok) return r.error;
  if (d.storage) for (const k of [...WEB_KEYS, OWNER_KEY, DEVICE_KEY]) d.storage.removeItem(k);
  try { await d.clearCache(); } catch { /* best effort */ }
  return "done";
}
