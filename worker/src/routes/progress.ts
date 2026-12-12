// Progress per subject: the server merges every PUT into the saved state, so no device's answers are lost.
import { Hono } from "hono";
import type { AppEnv } from "../env";
import { BodyError, MAX_BODY, readJson } from "../lib/body";
import { parseRow, parseStored, toState } from "../lib/rows";
import { requireUser } from "../lib/session";
import { mergeState, migrate, sameState, type State } from "../../../shared/state";
import { isSubjectId } from "../../../shared/subjects";

export const progress = new Hono<AppEnv>();

const ATTEMPTS = 3;

/**
 * Cap on one saved row (UTF-8 bytes of the merged state). Each PUT is already capped by MAX_BODY, but the merge is a
 * union, so without this a row could grow PUT after PUT until the free D1 database is full for everyone.
 * 512 KB is the value chosen by the owner on 10/12/2026 (threat model D7). A heavy real state is about a third of it today;
 * the margin barely shrinks over time: the device id is stable (one per browser, kept across sign-ins), so ids do not pile up per sign-in.
 */
export const MAX_PROGRESS_BYTES = 512 * 1024;

type Saved = { data: State; rev: number };

const readRow = (db: D1Database, userId: string, subject: string) =>
  db.prepare("SELECT data, rev FROM progress WHERE user_id = ?1 AND subject = ?2").bind(userId, subject).first<{ data: string; rev: number }>();

/**
 * Merges `incoming` into the saved state with optimistic concurrency on `rev`.
 * Returns the stored result, "too_large" when the merged state would pass MAX_PROGRESS_BYTES (nothing written),
 * or null when another write won all attempts.
 */
export async function saveProgress(db: D1Database, userId: string, subject: string, incoming: State): Promise<Saved | "too_large" | null> {
  for (let i = 0; i < ATTEMPTS; i++) {
    const row = await readRow(db, userId, subject);
    const saved = row ? parseStored(row.data) : null; // raw, so a row that needed migrating (or was corrupt) gets rewritten
    const merged = mergeState(toState(saved), incoming);
    if (row && sameState(merged, saved)) return { data: merged, rev: row.rev };

    const data = JSON.stringify(merged), now = Date.now();
    if (new TextEncoder().encode(data).byteLength > MAX_PROGRESS_BYTES) return "too_large";
    const res = row
      ? await db.prepare("UPDATE progress SET data = ?1, ver = ?2, rev = rev + 1, updated_at = ?3 WHERE user_id = ?4 AND subject = ?5 AND rev = ?6")
          .bind(data, merged.ver, now, userId, subject, row.rev)
          .run()
      : await db.prepare("INSERT INTO progress (user_id, subject, data, ver, rev, updated_at) VALUES (?1, ?2, ?3, ?4, 1, ?5) ON CONFLICT (user_id, subject) DO NOTHING")
          .bind(userId, subject, data, merged.ver, now)
          .run();
    if (res.meta.changes > 0) return { data: merged, rev: row ? row.rev + 1 : 1 };
  }
  return null;
}

progress.use("/progress/*", requireUser);

progress.get("/progress/:subject", async (c) => {
  const subject = c.req.param("subject");
  if (!isSubjectId(subject)) return c.json({ error: "unknown_subject" }, 404);
  const row = await readRow(c.env.DB, c.var.userId, subject);
  return c.json({ data: row ? parseRow(row.data) : null, rev: row?.rev ?? 0 });
});

progress.put("/progress/:subject", async (c) => {
  const subject = c.req.param("subject");
  if (!isSubjectId(subject)) return c.json({ error: "unknown_subject" }, 404);

  let body: unknown;
  try {
    body = await readJson(c.req.raw, MAX_BODY);
  } catch (e) {
    if (!(e instanceof BodyError)) throw e;
    return e.code === "too_large" ? c.json({ error: "too_large" }, 413) : c.json({ error: "bad_request" }, 400);
  }
  if (typeof body !== "object" || body === null || Array.isArray(body) || !("data" in body)) return c.json({ error: "bad_request" }, 400);

  const saved = await saveProgress(c.env.DB, c.var.userId, subject, migrate(body.data));
  if (!saved) return c.json({ error: "busy" }, 503);
  if (saved === "too_large") return c.json({ error: "too_large" }, 413);
  return c.json(saved);
});
