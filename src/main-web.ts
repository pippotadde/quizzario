// Entry point of the web build: session first (sign-in screen if needed), then the subject, its
// content downloaded from /content, the platform, and only then the app (boot.ts).
import "./styles/app.css";
import "./styles/math.css";
import "virtual:qz-fonts.css";
import "./styles/web.css";
import CONTENT from "virtual:qz-content";
import type { ContentSource } from "../shared/content-types";
import { setPlatform } from "./platform";
import { webPlatform } from "./platform-web";
import { setContent } from "./content/index-web";
import { pickSubject } from "./ui/subject-pick";
import { me } from "./web/api";
import { takeInvite } from "./web/invite";
import { checkOwner } from "./web/owner";
import { showGate, showLoadError } from "./web/gate";
import { initWebSettings } from "./web/settings";

function safeStorage(): Storage | null { try { return window.localStorage; } catch (e) { return null; } }

/** Never settles: the page is being reloaded. */
const halt = () => new Promise<never>(() => {});

/** Waits for a session (sign-in screen when there is none); resolves with the account's creation time. */
async function session(invite: string | null): Promise<number> {
  for (;;) {
    const r = await me();
    if (!r.ok) { await showLoadError(); continue; }
    if (r.value) return r.value.createdAt;
    await showGate({ invite });
  }
}

/** Downloads a subject's content; a lost session goes through the sign-in screen and reloads. */
async function download(url: string): Promise<ContentSource> {
  for (;;) {
    try {
      const res = await fetch(url, { credentials: "same-origin" });
      if (res.status === 401) {
        await showGate({ invite: null, expired: true });
        location.reload();
        return halt();
      }
      if (res.ok) return await res.json() as ContentSource;
    } catch (e) { /* network or bad JSON: offer a retry */ }
    await showLoadError();
  }
}

let expiring: Promise<void> | null = null;
/** The session ended while the app runs (any request): one sign-in screen, then a fresh start. */
function onExpired(): void {
  expiring ??= showGate({ invite: null, expired: true }).then(() => location.reload());
}

const invite = takeInvite(location, history);
const createdAt = await session(invite);
try { checkOwner(safeStorage(), createdAt); } catch (e) { /* storage blocked: nothing local to protect */ }
const id = await pickSubject();
setContent(id, await download(CONTENT[id]));
setPlatform(webPlatform(onExpired));
await import("./boot");
// Already loaded by boot.ts (after setPlatform, which src/ui/store.ts needs at load).
const { store } = await import("./ui/store");
initWebSettings(store);
