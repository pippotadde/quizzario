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

/** sessionStorage: the content URL that already got one reload for a 404. */
const RELOADED_KEY = "qzReloadedFor";

/** Reload for the first 404 of `url` in this tab, the retry screen after that. */
function after404(url: string): "reload" | "retry" {
  try {
    if (sessionStorage.getItem(RELOADED_KEY) === url) return "retry";
    sessionStorage.setItem(RELOADED_KEY, url);
    return "reload";
  } catch (e) { return "retry"; } // no sessionStorage: a reload loop could not be stopped
}

/** Downloads a subject's content; a lost session goes through the sign-in screen and reloads. */
async function download(url: string): Promise<ContentSource> {
  for (;;) {
    let gone = false;
    try {
      const res = await fetch(url, { credentials: "same-origin" });
      gone = res.status === 404;
      if (res.status === 401) {
        await showGate({ invite: null, expired: true });
        location.reload();
        return halt();
      }
      // 404: this page is older than the deploy that replaced the hashed file; a reload gets the new
      // index.html. Only once per URL: if the same URL is still missing, the retry screen instead.
      if (res.status === 404 && after404(url) === "reload") {
        location.reload();
        return halt();
      }
      if (res.ok) {
        const data = await res.json() as ContentSource;
        try { sessionStorage.removeItem(RELOADED_KEY); } catch (e) { /* nothing was stored */ }
        return data;
      }
    } catch (e) { /* network or bad JSON: offer a retry */ }
    await showLoadError();
    // Still 404 after the reload: fetching the same URL again cannot help, a reload might (new deploy).
    if (gone) { location.reload(); return halt(); }
  }
}

let expiring: Promise<void> | null = null;
/** Holds the store still; set once the app has booted. */
let suspendStore = (): void => {};
/** The session ended while the app runs (any request): one sign-in screen, then a fresh start. */
function onExpired(): void {
  // First of all: someone else may sign in at this screen, and the reload's pagehide flush would then
  // upload this account's progress with the new cookie. Unsent answers stay in localStorage and go
  // out after the reload (connect, then push) if the same person signs in.
  suspendStore();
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
suspendStore = () => store.suspend();
initWebSettings(store);
