// Where the saved state goes besides localStorage (ARCHITECTURE.md §5).
// claude-remote.ts: the claude.ai artifact database. A web server would be one more implementation.
import type { State } from "../../shared/state";

/** What the sync line on the home page says. */
export type SyncStatus = "local" | "login" | "connecting" | "synced" | "unreachable" | "failed" | "unavailable";

export interface Remote {
  /** Starts syncing; calls onRemote with the server copy (any shape: the store migrates it)
   *  first when it arrives, then whenever it changes. */
  connect(onRemote: (data: unknown) => void, onStatus: (s: SyncStatus) => void): Promise<void>;
  /** Normal save, after the store's debounce. Rejects if the copy did not reach the server. */
  push(s: State): Promise<void>;
  /** Page is being hidden or closed: start sending now, synchronously, best effort. */
  flush(s: State): void;
}
