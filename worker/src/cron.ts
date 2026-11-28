// Nightly clean-up: inactive accounts (cascade to sessions and progress), expired sessions, old usage rows.
import type { Env } from "./env";

export const INACTIVE_MS = 90 * 86_400_000;
const USAGE_KEEP_MS = 7 * 86_400_000;

export const scheduled = async (_event: ScheduledController, env: Env, _ctx: ExecutionContext): Promise<void> => {
  const now = Date.now();
  const oldestDay = new Date(now - USAGE_KEEP_MS).toISOString().slice(0, 10);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM users WHERE last_seen < ?").bind(now - INACTIVE_MS),
    env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now),
    env.DB.prepare("DELETE FROM usage WHERE day < ?").bind(oldestDay),
  ]);
};
