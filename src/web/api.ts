// Client of the Worker API for the web build: pure functions with an injectable fetch.
import type { SubjectId } from "../../shared/subjects";

export type ApiError = "invalid_code" | "invite_invalid" | "full" | "rate_limited" | "daily_limit" | "network" | "server" | "session_expired";
export type ApiResult<T> = { ok: true; value: T } | { ok: false; error: ApiError };

export const ERROR_TEXT: Record<ApiError, string> = {
  invalid_code: "Codice non valido. Controlla di averlo scritto bene.",
  invite_invalid: "Link d'invito non valido o scaduto. Chiedi quello nuovo nel gruppo della classe.",
  full: "La classe è al completo: non si possono creare altri account.",
  rate_limited: "Troppi tentativi. Aspetta un minuto e riprova.",
  daily_limit: "L'app ha raggiunto il limite di oggi. Riprova domani.",
  network: "Server non raggiungibile. Controlla la connessione e riprova.",
  server: "Qualcosa è andato storto sul server. Riprova tra poco.",
  session_expired: "Sessione scaduta: entra di nuovo con il tuo codice.",
};

const KNOWN = Object.keys(ERROR_TEXT);
const JSON_HEADERS = { "Content-Type": "application/json" };
const defaultFetch: typeof fetch = (...a) => fetch(...a);

type Raw = { status: number; body: unknown } | "network";

async function call(f: typeof fetch, url: string, init?: RequestInit): Promise<Raw> {
  let res: Response;
  try { res = await f(url, init); } catch { return "network"; }
  let body: unknown = null;
  try { body = await res.json(); } catch { /* empty or non-JSON body */ }
  return { status: res.status, body };
}

function errorOf(r: { status: number; body: unknown }): ApiError {
  const e = (r.body as { error?: unknown } | null)?.error;
  return typeof e === "string" && KNOWN.includes(e) ? (e as ApiError) : "server";
}

/** `call` that gives up after `ms` (request aborted, result "network"). */
async function callWithin(f: typeof fetch, url: string, ms: number): Promise<Raw> {
  const ctl = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<Raw>((resolve) => {
    timer = setTimeout(() => { ctl.abort(); resolve("network"); }, ms);
  });
  try { return await Promise.race([call(f, url, { signal: ctl.signal }), expired]); } finally { clearTimeout(timer); }
}

/** `limitMs`: give up after that long and answer "network" (no limit when undefined). */
export async function me(f: typeof fetch = defaultFetch, limitMs?: number): Promise<ApiResult<{ createdAt: number } | null>> {
  const r = await (limitMs === undefined ? call(f, "/api/me") : callWithin(f, "/api/me", limitMs));
  if (r === "network") return { ok: false, error: "network" };
  if (r.status === 401) return { ok: true, value: null };
  const createdAt = (r.body as { createdAt?: unknown } | null)?.createdAt;
  if (r.status === 200 && typeof createdAt === "number") return { ok: true, value: { createdAt } };
  return { ok: false, error: errorOf(r) };
}

export async function register(invite: string, f: typeof fetch = defaultFetch): Promise<ApiResult<{ code: string }>> {
  const r = await call(f, "/api/register", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ invite }) });
  if (r === "network") return { ok: false, error: "network" };
  const code = (r.body as { code?: unknown } | null)?.code;
  if (r.status === 201 && typeof code === "string") return { ok: true, value: { code } };
  return { ok: false, error: errorOf(r) };
}

export async function login(code: string, f: typeof fetch = defaultFetch): Promise<ApiResult<null>> {
  const r = await call(f, "/api/login", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ code }) });
  if (r === "network") return { ok: false, error: "network" };
  if (r.status === 204) return { ok: true, value: null };
  // 400 is not told apart from a wrong code.
  if (r.status === 400 || r.status === 401) return { ok: false, error: "invalid_code" };
  return { ok: false, error: errorOf(r) };
}

export async function logoutRequest(f: typeof fetch = defaultFetch): Promise<ApiResult<null>> {
  const r = await call(f, "/api/logout", { method: "POST", headers: JSON_HEADERS, body: "{}" });
  if (r === "network") return { ok: false, error: "network" };
  return r.status === 204 ? { ok: true, value: null } : { ok: false, error: errorOf(r) };
}

/** The server copy of a subject's progress (null: none yet). `limitMs`: give up after that long ("network"). */
export async function getProgress(subject: SubjectId, f: typeof fetch = defaultFetch, limitMs?: number): Promise<ApiResult<unknown>> {
  const url = "/api/progress/" + subject;
  const r = await (limitMs === undefined ? call(f, url) : callWithin(f, url, limitMs));
  if (r === "network") return { ok: false, error: "network" };
  if (r.status === 401) return { ok: false, error: "session_expired" };
  const body = r.body as { data?: unknown } | null;
  if (r.status === 200 && body && "data" in body) return { ok: true, value: body.data };
  return { ok: false, error: errorOf(r) };
}

export async function putProgress(subject: SubjectId, data: unknown, f: typeof fetch = defaultFetch): Promise<boolean> {
  const r = await call(f, "/api/progress/" + subject, { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify({ data }) });
  return r !== "network" && r.status >= 200 && r.status < 300;
}

// Does not use `call`: the body must reach the caller as the server's exact text, not parsed JSON.
export async function exportRequest(f: typeof fetch = defaultFetch): Promise<ApiResult<string>> {
  let res: Response;
  try { res = await f("/api/export"); } catch { return { ok: false, error: "network" }; }
  if (res.status === 200) {
    try { return { ok: true, value: await res.text() }; } catch { return { ok: false, error: "network" }; }
  }
  if (res.status === 401) return { ok: false, error: "session_expired" };
  let body: unknown = null;
  try { body = await res.json(); } catch { /* empty or non-JSON body */ }
  return { ok: false, error: errorOf({ status: res.status, body }) };
}

export async function deleteRequest(f: typeof fetch = defaultFetch): Promise<ApiResult<null>> {
  const r = await call(f, "/api/me", { method: "DELETE", headers: JSON_HEADERS, body: JSON.stringify({ confirm: "CANCELLA" }) });
  if (r === "network") return { ok: false, error: "network" };
  if (r.status === 401) return { ok: false, error: "session_expired" };
  return r.status === 204 ? { ok: true, value: null } : { ok: false, error: errorOf(r) };
}
