import { contentFor } from "../content";
import { shuffle } from "../core/random";
import MAPPA_HTML from "../mappa/mappa.html?raw";
import { S, pool, hist, isWrongNow, markSeen } from "./store";
import { $, toast } from "./dom";
import { renderHome } from "./home";
import { show, navSync, type Screen } from "./nav";
import { start } from "./quiz";
import { SUBJECT } from "./subject";

import type { FromMappa, ToMappa } from "../../shared/mappa-messages";

const CONTENT = contentFor(SUBJECT.id);

/* ---------- mappa dei protocolli (sezione con i dati dell'amica, in un iframe) ---------- */
export const MPT = CONTENT.mappaTitles;
export const MP_TOTAL = Object.keys(MPT).length;
let mapFrame: HTMLIFrameElement | null = null, mapPending: string | null = null, mapFrom: Screen = "home";
export let mapReady = false, mapCur: string | null = null;
export const setMapCur = (id: string | null): void => { mapCur = id; };
export function mapSend(o: ToMappa): void { if (mapFrame && mapReady) mapFrame.contentWindow!.postMessage(Object.assign({ qzMap: 1 }, o), "*"); }
export function openMappa(id: string | null): void {
  const cur = (["home", "allena", "quiz", "results", "corso"] as const).find(x => !$(x).hidden) || "home";
  mapFrom = cur;
  if (id) mapCur = id;
  show("mappa");
  if (!mapFrame) {
    mapFrame = document.createElement("iframe");
    mapFrame.title = "Mappa dei protocolli";
    mapPending = id || null;
    mapFrame.srcdoc = MAPPA_HTML;
    $("mappa").appendChild(mapFrame);
  } else if (mapReady) { if (id) mapSend({ type: "open", open: id }); }
  else mapPending = id || mapPending;
}

/** Wiring done once at start-up, in the original order (called by main-claude.ts). */
export function initMappa() {
  window.addEventListener("message", e => {
    if (!mapFrame || e.source !== mapFrame.contentWindow) return;
    const d: FromMappa = e.data || {}; if (!d.qzMap) return;
    if (d.type === "ready") { mapReady = true; mapSend({ type: "init", theme: S.prefs.theme, seen: Object.keys(S.ms), open: mapPending }); mapPending = null; }
    else if (d.type === "nav") { mapCur = typeof d.id === "string" && MPT[d.id] ? d.id : null; if (!$("mappa").hidden) navSync(); }
    else if (d.type === "seen" && typeof d.id === "string" && d.id) markSeen("ms", d.id);
    else if (d.type === "quiz" && Array.isArray(d.ids)) {
      const ids = new Set(d.ids), qs = pool(q => ids.has(q.n));
      if (!qs.length) { toast("Nessun quiz disponibile con le impostazioni attuali"); return; }
      const fresh = shuffle(qs.filter(q => !hist(q.n) || isWrongNow(q.n))), rest = shuffle(qs.filter(q => hist(q.n) && !isWrongNow(q.n)));
      start(fresh.concat(rest).slice(0, Math.max(S.prefs.count, Math.min(qs.length, 33))), { label: "Mappa · " + String(d.title || "") });
    }
  });
  $("mapBack").onclick = () => { if (mapFrom === "home" || mapFrom === "allena") { show(mapFrom); renderHome(); } else show(mapFrom); };
  $("mapOpen").onclick = () => openMappa(null);
  $("mapOpen").hidden = !SUBJECT.hasMappa;
  document.addEventListener("click", e => { const b = (e.target as Element).closest && (e.target as Element).closest<HTMLElement>("[data-mp]"); if (b) openMappa(b.dataset.mp ?? null); });
}
