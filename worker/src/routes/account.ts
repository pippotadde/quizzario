// Data export and account deletion.
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../env";
import { requireUser, clearSessionCookie } from "../lib/session";
import { migrate, type State } from "../../../shared/state";
import { isSubjectId, type SubjectId } from "../../../shared/subjects";

export const account = new Hono<AppEnv>();

account.use("/export", requireUser);
account.use("/me", requireUser);

/** Parses a stored row; a corrupt one falls back to migrate's default state. */
const parseRow = (data: string): State => {
  try {
    return migrate(JSON.parse(data));
  } catch {
    return migrate(null);
  }
};

account.get("/export", async (c) => {
  const user = await c.env.DB.prepare("SELECT created_at AS createdAt, last_seen AS lastSeen FROM users WHERE id = ?1")
    .bind(c.var.userId)
    .first<{ createdAt: number; lastSeen: number }>();
  if (!user) return c.json({ error: "no_session" }, 401);
  const { results } = await c.env.DB.prepare("SELECT subject, data FROM progress WHERE user_id = ?1").bind(c.var.userId).all<{ subject: string; data: string }>();

  const progress: Partial<Record<SubjectId, State>> = {};
  for (const row of results) if (isSubjectId(row.subject)) progress[row.subject] = parseRow(row.data);

  c.header("Content-Disposition", 'attachment; filename="quizzario-export.json"');
  return c.json({ app: "quizzario", exported: new Date().toISOString(), user, progress });
});

const DeleteBody = z.object({ confirm: z.literal("CANCELLA") });

account.delete("/me", async (c) => {
  if (!DeleteBody.safeParse(await c.req.json().catch(() => null)).success) return c.json({ error: "confirm_required" }, 400);
  // Sessions and progress go with the user (ON DELETE CASCADE).
  await c.env.DB.prepare("DELETE FROM users WHERE id = ?1").bind(c.var.userId).run();
  clearSessionCookie(c);
  return c.body(null, 204);
});
