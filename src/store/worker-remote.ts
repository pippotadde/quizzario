// Remote for the web app: the Worker API (GET/PUT /api/progress/:subject, session cookie).
// The server merges every PUT into the saved state and answers with the merged copy.
import type { SubjectId } from "../../shared/subjects";
import type { Remote, SyncStatus } from "./remote";

export type WorkerRemoteOptions = {
  subject: SubjectId;
  /** The session is gone (401). */
  onExpired: () => void;
  /** A PUT got 413: the saved progress of this subject would pass the server's size cap. */
  onTooLarge?: () => void;
  fetch?: typeof fetch;
  doc?: Pick<Document, "addEventListener" | "visibilityState">;
  win?: Pick<Window, "addEventListener">;
};

/** Bodies above this are gzipped when CompressionStream exists. */
const GZIP_OVER = 1024;
/** Browsers cap keepalive request bodies at 64 KiB; stay below. */
const KEEPALIVE_MAX = 60000;

async function gzip(text: string): Promise<Uint8Array> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export function workerRemote(o: WorkerRemoteOptions): Remote {
  const doFetch: typeof fetch = o.fetch ?? ((...a) => fetch(...a));
  const doc = o.doc ?? (typeof document !== "undefined" ? document : undefined);
  const win = o.win ?? (typeof window !== "undefined" ? window : undefined);
  const url = "/api/progress/" + o.subject;
  const canGzip = typeof CompressionStream !== "undefined";
  const put = (body: string | Uint8Array, gz: boolean, keepalive: boolean) =>
    doFetch(url, {
      method: "PUT",
      credentials: "same-origin",
      headers: gz ? { "Content-Type": "application/json", "Content-Encoding": "gzip" } : { "Content-Type": "application/json" },
      body: body as BodyInit,
      ...(keepalive ? { keepalive: true } : {}),
    });

  let getting = false;
  let onRemote: (data: unknown) => void = () => {};
  let onStatus: (s: SyncStatus) => void = () => {};

  const load = async () => {
    if (getting) return;
    getting = true;
    try {
      const res = await doFetch(url, { credentials: "same-origin" });
      if (res.status === 401) { o.onExpired(); onStatus("unavailable"); }
      else if (res.ok) onRemote(((await res.json()) as { data: unknown }).data);
      else onStatus("failed");
    } catch {
      onStatus("unreachable");
    } finally {
      getting = false;
    }
  };

  return {
    async connect(r, s) {
      onRemote = r;
      onStatus = s;
      if (doc) doc.addEventListener("visibilitychange", () => { if (doc.visibilityState === "visible") void load(); });
      if (win) win.addEventListener("online", () => { void load(); });
      onStatus("connecting");
      await load();
    },
    async push(s) {
      const text = JSON.stringify({ data: s });
      const big = canGzip && new TextEncoder().encode(text).length > GZIP_OVER;
      const res = await (big ? put(await gzip(text), true, false) : put(text, false, false));
      if (res.status === 401) { o.onExpired(); throw new Error("session expired"); }
      if (res.status === 413 && o.onTooLarge) o.onTooLarge();
      if (!res.ok) throw new Error("push failed: " + res.status);
      onRemote(((await res.json()) as { data: unknown }).data);
    },
    flush(s) {
      const text = JSON.stringify({ data: s });
      if (new TextEncoder().encode(text).length <= KEEPALIVE_MAX) { put(text, false, true).catch(() => {}); return; }
      if (!canGzip) { put(text, false, false).catch(() => {}); return; }
      // Over 60 KB: the request waits for gzip, and during pagehide the page may be gone before it
      // leaves. Nothing is lost: the data stay in localStorage and go out at the next start.
      gzip(text).then(b => put(b, true, b.length <= KEEPALIVE_MAX)).catch(() => {});
    },
  };
}
