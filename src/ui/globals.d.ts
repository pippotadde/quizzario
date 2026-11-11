// The claude.ai runtime, present only inside a published artifact (and in dev/claude-stub.js).
// Only the parts the app uses are typed.
export interface DocSnapshot {
  exists: boolean;
  data(): unknown;
  metadata?: { fromCache?: boolean; hasPendingWrites?: boolean };
}
export interface DocRef {
  set(data: unknown): Promise<void>;
  onSnapshot(next: (snap: DocSnapshot) => void, error?: (err: unknown) => void): () => void;
}
export interface ClaudeDb { doc(path: string): DocRef }
export interface ClaudeUser { id(): Promise<string | null | undefined> }
/** Rejections carry a code: "declined" (the viewer said no), "unavailable", "rate_limited"... */
export interface ClaudeDownloads { save(req: { filename: string; data: string | Blob }): Promise<{ status: "saved" | "delivered" }> }

declare global {
  interface Window {
    claude?: {
      use(name: "db"): Promise<ClaudeDb | null>;
      use(name: "user"): Promise<ClaudeUser | null>;
      use(name: "downloads"): Promise<ClaudeDownloads | null>;
    };
    /** Test hook set by main-claude.ts (read by the Playwright tests). */
    __qz?: object;
  }
}
