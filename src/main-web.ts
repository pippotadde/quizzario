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
import { ERROR_TEXT, getProgress, me } from "./web/api";
import { chooseDevice } from "./web/device";
import { takeInvite } from "./web/invite";
import { checkOwner, meLimit, offlineOwner } from "./web/owner";
import { saveCode, showGate, showLoadError } from "./web/gate";
import { initWebSettings } from "./web/settings";
import { registerSw } from "./web/sw-register";
import { NAV_TIMEOUT_MS } from "./sw/policy";
import { setWebTexts, watchToasts } from "./web/report-text";

function safeStorage(): Storage | null { try { return window.localStorage; } catch (e) { return null; } }

/** Never settles: the page is being reloaded. */
const halt = () => new Promise<never>(() => {});

/** Waits for a session (sign-in screen when there is none); resolves with the account's creation time,
 *  the code typed or received at the sign-in screen (null: the session was already there) and whether the
 *  start is offline (no answer from /api/me). */
async function session(invite: string | null): Promise<{ createdAt: number; code: string | null; offline: boolean }> {
  let code: string | null = null;
  for (;;) {
    // With an owner, a /api/me slower than the service worker's navigation timeout counts as no network.
    const r = await me(undefined, meLimit(safeStorage()));
    // No network but this browser already has an owner: start as if the session were there; a 401 later
    // brings the sign-in screen as usual.
    if (!r.ok && r.error === "network") {
      const owner = offlineOwner(safeStorage());
      if (owner !== null) return { createdAt: owner, code: null, offline: true };
    }
    if (!r.ok) { await showLoadError(r.error === "network" ? undefined : ERROR_TEXT[r.error]); continue; }
    if (r.value) return { createdAt: r.value.createdAt, code, offline: false };
    code = await showGate({ invite });
  }
}

/** Signed in: another account's local data go first, then the code is kept (checkOwner clears it too). */
function adopt(createdAt: number, code: string | null): void {
  try { checkOwner(safeStorage(), createdAt); } catch (e) { /* storage blocked: nothing local to protect */ }
  if (code) saveCode(code);
}

/** The session expired and `showGate` resolved with `code`: keep it for this account, then start again. */
async function restart(code: string): Promise<never> {
  // After the reload the session is already there, so session() would not see the code.
  const r = await me();
  if (r.ok && r.value) adopt(r.value.createdAt, code);
  location.reload();
  return halt();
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
      if (res.status === 401) return restart(await showGate({ invite: null, expired: true }));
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
  expiring ??= showGate({ invite: null, expired: true }).then(restart);
}

registerSw();
setWebTexts(document); // B15: the static page speaks of Claude, the web build does not
watchToasts(document); // the summary toast says «incollalo nella chat»: rewritten for the web

const invite = takeInvite(location, history);
const signedIn = await session(invite);
adopt(signedIn.createdAt, signedIn.code);
const id = await pickSubject();
setContent(id, await download(CONTENT[id]));
// B19: the same id for this browser and account, once the server copy of the subject is in the local one.
// Offline start: the same time limit as /api/me, then a random id for this start.
const limit = signedIn.offline ? NAV_TIMEOUT_MS : undefined;
const device = await chooseDevice({ storage: safeStorage(), createdAt: signedIn.createdAt, subject: id, getProgress: s => getProgress(s, undefined, limit) });
setPlatform(webPlatform(onExpired));
await import("./boot");
// Already loaded by boot.ts (after setPlatform, which src/ui/store.ts needs at load).
const { store } = await import("./ui/store");
// Another tab starting at the same moment wrote its own id in between: start again rather than use an id
// whose counters this copy may not hold.
if (device !== null && store.device !== device) { location.reload(); await halt(); }
suspendStore = () => store.suspend();
initWebSettings(store);
