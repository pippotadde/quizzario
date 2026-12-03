// Account panel in Oggi (web build only): the personal code and logout.
import { ERROR_TEXT, logoutRequest, putProgress } from "./api";
import { logout } from "./logout";
import { clearContentCache } from "./content-cache";
import { copyCode, downloadCode, storedCode } from "./gate";
import { $, esc, toast } from "../ui/dom";
import type { Store } from "../store/store";

function safeStorage(): Storage | null { try { return window.localStorage; } catch (e) { return null; } }

/** `store`: the app's store, held still while logging out (see Store.suspend). */
export function initWebSettings(store: Pick<Store, "suspend" | "resume">): void {
  const opts = document.querySelector("#home .panel.opts");
  if (!opts) throw new Error("web settings: .panel.opts not found");
  const code = storedCode();
  opts.insertAdjacentHTML("afterend",
    `<h2>Account</h2>
    <div class="panel account" id="account">
      <div>Il tuo codice personale</div>
      ${code ? `<p class="mono acc-code" id="accCode">${esc(code)}</p>` : `<p class="note acc-none">Non salvato su questo dispositivo</p>`}
      <div class="row">
        ${code ? `<button class="btn" type="button" id="accCopy">Copia</button><button class="btn" type="button" id="accDl">Scarica come file</button>` : ""}
        <button class="btn" type="button" id="accOut">Esci</button>
      </div>
      <div id="logoutConfirm" hidden class="panel" style="margin-top:10px">
        <div style="font-size:14.5px">Alcuni progressi non sono ancora arrivati al server: se esci adesso, su questo dispositivo si perdono. Esci lo stesso?</div>
        <div class="row" style="margin-top:10px"><button class="btn" id="logoutYes" type="button" style="border-color:var(--ko);color:var(--ko)">Esci lo stesso</button><button class="btn" id="logoutNo" type="button">Annulla</button></div>
      </div>
    </div>`);
  if (code) {
    $("accCopy").onclick = () => { void copyCode(code, $("accCode")); };
    $("accDl").onclick = () => downloadCode(code);
  }
  const out = $<HTMLButtonElement>("accOut");
  const confirmUnsent = () => new Promise<boolean>(resolve => {
    const box = $("logoutConfirm");
    box.hidden = false;
    // The question is not modal: answers given meanwhile are saved as usual; held still again on
    // «Esci lo stesso», before the logout request clears the keys.
    store.resume();
    const answer = (yes: boolean) => { if (yes) store.suspend(); box.hidden = true; resolve(yes); };
    $("logoutYes").onclick = () => answer(true);
    $("logoutNo").onclick = () => answer(false);
  });
  out.onclick = async () => {
    out.disabled = true;
    // Before logout clears the keys: a push answering late must not write the progress back.
    store.suspend();
    let r: Awaited<ReturnType<typeof logout>>;
    try {
      r = await logout({ storage: safeStorage(), putProgress: (s, d) => putProgress(s, d), logoutRequest: () => logoutRequest(), confirmUnsent, clearCache: () => clearContentCache() });
    } catch (e) {
      r = "server"; // unexpected: keep the app usable
    }
    if (r === "done") { location.replace("/"); return; }
    store.resume();
    out.disabled = false;
    if (r !== "cancelled") toast(ERROR_TEXT[r]);
  };
}
