// Worker entry: Hono app with the /api routes (ARCHITECTURE.md §7). Routes come in steps 5.2–5.3.
import { Hono } from "hono";

export type Env = { DB: D1Database };

const app = new Hono<{ Bindings: Env }>();

// Short errors without internal details on every /api route.
app.onError((_err, c) => c.json({ error: "internal" }, 500));
app.notFound((c) => c.json({ error: "not_found" }, 404));

app.get("/api/health", async (c) => {
  const row = await c.env.DB.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type = 'table' AND name IN ('users', 'sessions', 'progress')").first<{ n: number }>();
  return c.json({ ok: true, tables: row?.n ?? 0 });
});

export default app;
