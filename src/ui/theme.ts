// Light / dark / automatic theme, also sent to the Mappa iframe; "Lettura facilitata".
import type { Theme } from "../../shared/state";
import { S, setPref } from "./store";
import { $ } from "./dom";
import { mapSend } from "./mappa";


/** Wiring done once at start-up, in the original order (called by main-claude.ts). */
export function initTheme() {
  /* ---------- theme ---------- */
  (function () {
    const names: Record<Theme, string> = { auto: "auto", light: "chiaro", dark: "scuro" };
    const apply = () => { const t = S.prefs.theme; if (t === "auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", t); $("theme").textContent = "Tema: " + names[t]; mapSend({ type: "theme", theme: t }); };
    apply();
    document.addEventListener("themesync", apply);
    $("theme").onclick = () => { setPref({ theme: ({ auto: "light", light: "dark", dark: "auto" } as const)[S.prefs.theme] || "auto" }); apply(); };
  })();
  /* ---------- "Lettura facilitata" (6.6d): html[data-easy], saved in prefs ---------- */
  const easy = () => { document.documentElement.toggleAttribute("data-easy", S.prefs.easy); $<HTMLInputElement>("optEasy").checked = S.prefs.easy; };
  easy();
  document.addEventListener("themesync", easy);
  $("optEasy").onchange = e => { setPref({ easy: (e.target as HTMLInputElement).checked }); easy(); };

}
