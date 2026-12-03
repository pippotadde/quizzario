// What differs between the builds (claude.ai artifact, web): where progress is stored, how it syncs, how the
// Mappa frame gets its page. Each entry point sets it before any UI module is evaluated.
import type { Subject } from "../shared/subjects";
import type { Remote } from "./store/remote";

export interface Platform {
  storageKey(s: Subject): string;
  remote(s: Subject): Remote;
  mappaFrame(f: HTMLIFrameElement): void;
}

let current: Platform | null = null;

export function setPlatform(p: Platform): void { current = p; }

export function platform(): Platform {
  if (!current) throw new Error("platform not set");
  return current;
}
