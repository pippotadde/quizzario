import { SCENES } from "./scenes/index";
import { $ } from "./dom";
import { renderHome } from "./home";
import { MPT, mapCur, mapSend, openMappa, setMapCur } from "./mappa";
import { R, timerId, finish } from "./quiz";
import { SC, openScene, scClose, scDock } from "./scenes/engine";
import { coCur, openCorso } from "./corso";

export function show(id) { if (id !== "corso") scDock(); ["home", "allena", "quiz", "results", "mappa", "corso"].forEach(s => $(s).hidden = s !== id); tabSync(id); if (id !== "mappa") window.scrollTo(0, 0); navSync(); }
// the tab bar (bottom on the phone, left on the PC) shows only on the four main places
export function tabSync(id) {
  document.body.classList.toggle("has-tabs", ["home", "allena", "corso"].includes(id));
  const cur = { home: "tabHome", allena: "tabQuiz", corso: "coOpen" }[id];
  document.querySelectorAll<HTMLElement>("#tabs button").forEach(b => { if (b.id === cur) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
}
/* ---------- navigation: one history entry per screen (B01, phase 6.2) ---------- */
// Hashes: "" home (Oggi), #allenati (Quiz tab), #quiz, #risultati, #corso[/cNN], #mappa[/node], #scena/id (full-screen scene only).
// history.state.d is the depth; navStack[d] remembers the hash of each entry seen in this page.
const navStack = [];
let navT = 0;
export function navHash() {
  if (!$("scena").hidden && SC) return "#scena/" + SC.sc.id;
  const v = ["quiz", "results", "mappa", "corso", "allena"].find(x => !$(x).hidden);
  if (v === "allena") return "#allenati";
  if (v === "quiz") return "#quiz";
  if (v === "results") return "#risultati";
  if (v === "corso") return "#corso" + (coCur ? "/" + coCur : "");
  if (v === "mappa") return "#mappa" + (mapCur ? "/" + mapCur : "");
  return "";
}
export const navNow = () => location.hash === "#" ? "" : location.hash;
export const navDepth = () => { const st = history.state; return st && typeof st.d === "number" ? st.d : 0; };
export const navUrl = h => h || location.pathname + location.search;
export function navSync() { clearTimeout(navT); navT = setTimeout(navApply, 0); }
export function navApply() {
  const cur = navNow(), tgt = navHash(), d = navDepth();
  if (cur === tgt) return;
  try {
    if (d > 0 && navStack[d - 1] === tgt) { history.back(); return; } // in-app "back" buttons reuse the entry
    if (cur.startsWith("#scena") || (cur === "#quiz" && !/^#(mappa|scena)/.test(tgt))) { history.replaceState({ d }, "", navUrl(tgt)); navStack[d] = tgt; }
    else { history.pushState({ d: d + 1 }, "", navUrl(tgt)); navStack.length = d + 1; navStack[d + 1] = tgt; }
  } catch (e) {}
}
export function route(h) {
  h = h === "#" ? "" : h || "";
  if (h === navHash()) return;
  const [v, a] = h.slice(1).split("/");
  if (!$("quiz").hidden && $("scena").hidden && v !== "quiz" && R && !R.over) {
    // leaving a quiz with Back works like "Esci"
    if (Object.keys(R.ans).length) { if (R.opt.sim) $("quitConfirm").hidden = false; else finish(true); navSync(); return; }
    clearInterval(timerId); $("quitConfirm").hidden = true; R.over = true;
  }
  if (v === "scena" && SCENES[a]) { openScene(a, 0); return; }
  if (!$("scena").hidden) { scClose(); if (h === navHash()) return; }
  if (v === "corso") openCorso(a || null);
  else if (v === "mappa") {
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
  navStack[navDepth()] = navNow();

}
