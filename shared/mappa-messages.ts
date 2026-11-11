// postMessage protocol between the app and the Mappa iframe (src/mappa/mappa.html).
// Every message carries qzMap: 1 so other frames' messages are ignored.
import type { Theme } from "./state";

/** App → Mappa. */
export type ToMappa =
  | { type: "theme"; theme: Theme }
  | { type: "init"; theme: Theme; seen: string[]; open: string | null }
  | { type: "open"; open: string }
  | { type: "home" };

/** Mappa → App. It crosses a frame boundary, so every field is checked before use. */
export interface FromMappa {
  qzMap?: unknown;
  type?: unknown;
  /** Page id ("nav", "seen"). */
  id?: unknown;
  /** Quiz numbers ("quiz"). */
  ids?: unknown;
  title?: unknown;
}
