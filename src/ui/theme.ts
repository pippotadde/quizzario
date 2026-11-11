// Light / dark / automatic theme, also sent to the Mappa iframe.
import type { Theme } from "../../shared/state";
import { S, save } from "./store";
import { $ } from "./dom";
import { mapSend } from "./mappa";


/** Wiring done once at start-up, in the original order (called by main-claude.ts). */
export function initTheme() {
  /* ---------- theme ---------- */
  (function () {
    const names: Record<Theme, string> = { auto: "auto", light: "chiaro", dark: "scuro" };
    const apply = () => { if (S.theme === "auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", S.theme); $("theme").textContent = "Tema: " + names[S.theme]; mapSend({ type: "theme", theme: S.theme }); };
    apply();
    document.addEventListener("themesync", apply);
    $("theme").onclick = () => { S.theme = ({ auto: "light", light: "dark", dark: "auto" } as const)[S.theme] || "auto"; save(); apply(); };
  })();

}
