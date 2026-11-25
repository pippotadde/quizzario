import { $ } from "./dom";
import { renderHome } from "./home";
import { MPT, mapCur, mapSend, openMappa, setMapCur } from "./mappa";
import { R, timerId, finish } from "./quiz";
import { SC, scClose } from "./scenes/engine";
import { FG, figClose } from "./figures/engine";
import { hasVisual, openVisual, visualDock } from "./visual";
import { coCur, openCorso, secUpdate } from "./corso";
import { SUBJECT } from "./subject";
import { exCur, openEsercizi } from "./esercizi";

/** Screens (sections of index.html); only one is visible. */
export type Screen = "home" | "allena" | "quiz" | "results" | "mappa" | "corso" | "esercizi";
const SCREENS: Screen[] = ["home", "allena", "quiz", "results", "mappa", "corso", "esercizi"];
export function show(id: Screen): void { if (id !== "corso") visualDock(); SCREENS.forEach(s => $(s).hidden = s !== id); tabSync(id); if (id !== "mappa") window.scrollTo(0, 0); navSync(); }
// the tab bar (bottom on the phone, left on the PC) shows only on the four main places
export function tabSync(id: Screen): void {
  document.body.classList.toggle("has-tabs", ["home", "allena", "corso", "esercizi"].includes(id));
  document.body.classList.toggle("co-reading", id === "corso" && !!coCur);
  secUpdate();
  const cur = ({ home: "tabHome", allena: "tabQuiz", corso: "coOpen", esercizi: "exOpen" } as Partial<Record<Screen, string>>)[id];
  document.querySelectorAll<HTMLElement>("#tabs button").forEach(b => { if (b.id === cur) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
}
/* ---------- navigation: one history entry per screen (B01, phase 6.2) ---------- */
// Hashes: "" home (Oggi), #allenati (Quiz tab), #quiz, #risultati, #corso[/cNN], #esercizi[/id], #mappa[/node], #scena/id (full-screen scene or figure only).
// history.state.d is the depth; navStack[d] remembers the hash of each entry seen in this page.
const navStack: string[] = [];
let navT: ReturnType<typeof setTimeout> | undefined;
export function navHash(): string {
  if (!$("scena").hidden && SC) return "#scena/" + SC.sc.id;
  if (!$("figura").hidden && FG) return "#scena/" + FG.fg.id;
  const v = ["quiz", "results", "mappa", "corso", "esercizi", "allena"].find(x => !$(x).hidden);
  if (v === "allena") return "#allenati";
  if (v === "quiz") return "#quiz";
  if (v === "results") return "#risultati";
  if (v === "corso") return "#corso" + (coCur ? "/" + coCur : "");
  if (v === "esercizi") return "#esercizi" + (exCur ? "/" + exCur : "");
  if (v === "mappa") return "#mappa" + (mapCur ? "/" + mapCur : "");
  return "";
}
export const navNow = (): string => location.hash === "#" ? "" : location.hash;
export const navDepth = (): number => { const st = history.state; return st && typeof st.d === "number" ? st.d : 0; };
export const navUrl = (h: string): string => h || location.pathname + location.search;
export function navSync(): void { clearTimeout(navT); navT = setTimeout(navApply, 0); }
export function navApply(): void {
  const cur = navNow(), tgt = navHash(), d = navDepth();
  if (cur === tgt) return;
  try {
    if (d > 0 && navStack[d - 1] === tgt) { history.back(); return; } // in-app "back" buttons reuse the entry
    if (cur.startsWith("#scena") || (cur === "#quiz" && !/^#(mappa|scena|corso\/)/.test(tgt))) { history.replaceState({ d }, "", navUrl(tgt)); navStack[d] = tgt; }
    else { history.pushState({ d: d + 1 }, "", navUrl(tgt)); navStack.length = d + 1; navStack[d + 1] = tgt; }
  } catch (e) {}
}
export function route(h: string): void {
  h = h === "#" ? "" : h || "";
  if (h === navHash()) return;
  const [v, a] = h.slice(1).split("/");
  if (!$("quiz").hidden && $("scena").hidden && $("figura").hidden && v !== "quiz" && R && !R.over) {
    // leaving a quiz with Back works like "Esci"
    if (Object.keys(R.ans).length) { if (R.opt.sim) $("quitConfirm").hidden = false; else finish(true); navSync(); return; }
    clearInterval(timerId); $("quitConfirm").hidden = true; R.over = true;
  }
  if (v === "scena" && hasVisual(a)) { openVisual(a, 0); return; }
  if (!$("scena").hidden) { scClose(); if (h === navHash()) return; }
  if (!$("figura").hidden) { figClose(); if (h === navHash()) return; }
  if (v === "corso") openCorso(a || null);
  else if (v === "esercizi" && SUBJECT.hasExercises) openEsercizi(a || null);
  else if (v === "mappa" && SUBJECT.hasMappa) {
    if (!$("mappa").hidden) { setMapCur(a && MPT[a] ? a : null); mapSend(mapCur ? { type: "open", open: mapCur } : { type: "home" }); }
    else openMappa(a && MPT[a] ? a : null);
  }
  else if (v === "allenati") { show("allena"); renderHome(); }
  else if (v === "quiz" && R && !R.over) show("quiz");
  else if (v === "risultati" && R && R.over && $("rtitle").textContent) show("results");
  else { show("home"); renderHome(); }
  navSync();
}

/** Wiring done once at start-up, in the original order (called by main-claude.ts). */
export function initNav() {
  $("tabHome").onclick = () => { show("home"); renderHome(); };
  $("tabQuiz").onclick = () => { show("allena"); renderHome(); };

  window.addEventListener("popstate", () => { navStack[navDepth()] = navNow(); route(navNow()); });
  try { history.replaceState({ d: navDepth() }, "", location.href); } catch (e) {}
  // every screen places its own scroll (show(), openCorso with a section): the browser must not restore an old one after Back
  try { history.scrollRestoration = "manual"; } catch (e) {}
  navStack[navDepth()] = navNow();

}
