// Account panel in Oggi (web build only): the personal code, copy and download of it, logout,
// export of the user's data and account deletion (typed confirmation). While the deletion request
// is running every control of the panel is inert, so no second request or logout can start; while a
// logout runs the deletion can start only from its unsent-progress question (which it then cancels).
import { ERROR_TEXT, deleteRequest, exportRequest, logoutRequest, putProgress } from "./api";
import { DELETE_WORD, deleteAccount, exportAccount } from "./account";
import { logout } from "./logout";
import { clearContentCache } from "./content-cache";
import { LEGAL_LINKS, copyCode, downloadCode, downloadFile, storedCode } from "./gate";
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
      <p class="note acc-note">Se non entri per 3 mesi, l'account e i progressi vengono cancellati.</p>
      <div class="row">
        <button class="btn" type="button" id="accExport">Scarica i miei dati</button>
        <button class="btn" type="button" id="accDel" style="border-color:var(--ko);color:var(--ko)">Cancella account</button>
      </div>
      <div id="delConfirm" hidden class="panel" style="margin-top:10px">
        <div style="font-size:14.5px">Cancelli l'account e tutti i progressi, su tutti i dispositivi. Sugli altri dispositivi la copia locale sparisce al prossimo accesso. Non si può annullare.</div>
        <label for="delWord" style="display:block;margin-top:10px;font-size:14px">Per confermare scrivi ${DELETE_WORD}</label>
        <input id="delWord" class="mono" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false">
        <div class="row" style="margin-top:10px"><button class="btn" id="delYes" type="button" disabled style="border-color:var(--ko);color:var(--ko)">Cancella per sempre</button><button class="btn" id="delNo" type="button">Annulla</button></div>
      </div>
    </div>
    ${LEGAL_LINKS}`);
  if (code) {
    $("accCopy").onclick = () => { void copyCode(code, $("accCode")); };
    $("accDl").onclick = () => downloadCode(code);
  }
  const out = $<HTMLButtonElement>("accOut");
  let deleting = false; // set while the DELETE request runs; guards logout and export too
  let closeQuestion: (() => void) | null = null; // closes the open unsent-progress question as «Annulla»
  let loggingOut = false; // set while «Esci» runs (upload, question, logout request)
  // Outside the question the logout may already be uploading or ending the session: a deletion then
  // would fail with 401 and resume the store, which could write the progress back after logout.
  const deletionBlocked = () => loggingOut && closeQuestion === null;
  let sync = () => {}; // set below, with the deletion controls
  const confirmUnsent = () => new Promise<boolean>(resolve => {
    if (deleting) { resolve(false); return; } // the deletion began while logout was uploading
    const box = $("logoutConfirm");
    box.hidden = false;
    // The question is not modal: answers given meanwhile are saved as usual; held still again on
    // «Esci lo stesso», before the logout request clears the keys.
    store.resume();
    let done = false; // a hidden question's buttons must not answer twice
    const answer = (yes: boolean) => { if (done) return; done = true; closeQuestion = null; sync(); if (yes) store.suspend(); box.hidden = true; resolve(yes); };
    closeQuestion = () => answer(false);
    sync();
    $("logoutYes").onclick = () => { if (!deleting) answer(true); };
    $("logoutNo").onclick = () => { if (!deleting) answer(false); };
  });
  out.onclick = async () => {
    if (deleting) return;
    out.disabled = true;
    loggingOut = true;
    sync();
    // Before logout clears the keys: a push answering late must not write the progress back.
    store.suspend();
    let r: Awaited<ReturnType<typeof logout>>;
    try {
      r = await logout({ storage: safeStorage(), putProgress: (s, d) => putProgress(s, d), logoutRequest: () => logoutRequest(), confirmUnsent, clearCache: () => clearContentCache() });
    } catch (e) {
      r = "server"; // unexpected: keep the app usable
    }
    if (r === "done") { location.replace("/"); return; }
    loggingOut = false;
    sync();
    if (deleting) return; // the deletion closed the question: it owns the store and the panel now
    store.resume();
    out.disabled = false;
    if (r !== "cancelled") toast(ERROR_TEXT[r]);
  };
  const exp = $<HTMLButtonElement>("accExport");
  exp.onclick = async () => {
    if (deleting) return;
    exp.disabled = true;
    try {
      const r = await exportAccount({
        storage: safeStorage(), putProgress: (s, d) => putProgress(s, d), exportRequest: () => exportRequest(),
        save: json => downloadFile("quizzario-export.json", json, "application/json"),
      });
      toast(!r.ok ? ERROR_TEXT[r.error]
        : r.complete ? "Dati scaricati" : "Dati scaricati. Alcune risposte recenti non sono ancora sul server e nel file mancano.");
    } catch (e) {
      toast(ERROR_TEXT.server); // unexpected: keep the app usable
    }
    if (!deleting) exp.disabled = false;
  };

  const del = $<HTMLButtonElement>("accDel");
  const word = $<HTMLInputElement>("delWord");
  const yes = $<HTMLButtonElement>("delYes");
  const no = $<HTMLButtonElement>("delNo");
  sync = () => { if (!deleting) yes.disabled = deletionBlocked() || word.value.trim().toUpperCase() !== DELETE_WORD; };
  word.oninput = sync;
  del.onclick = () => { $("delConfirm").hidden = false; word.focus(); };
  no.onclick = () => { word.value = ""; sync(); $("delConfirm").hidden = true; };
  yes.onclick = async () => {
    if (deleting || deletionBlocked() || word.value.trim().toUpperCase() !== DELETE_WORD) return;
    deleting = true;
    yes.disabled = no.disabled = del.disabled = word.disabled = out.disabled = exp.disabled = true;
    // Before the keys are removed: a push answering late must not write the progress back.
    store.suspend();
    closeQuestion?.(); // an open logout question ends as «Annulla»: no logout during the deletion
    let r: Awaited<ReturnType<typeof deleteAccount>>;
    try {
      r = await deleteAccount({ storage: safeStorage(), deleteRequest: () => deleteRequest(), clearCache: () => clearContentCache() });
    } catch (e) {
      r = "server"; // unexpected: keep the app usable
    }
    if (r === "done") { location.replace("/"); return; }
    deleting = false;
    // A logout still running (its question was closed, its end not reached yet) resumes the store and
    // re-enables «Esci» itself.
    if (!loggingOut) { store.resume(); out.disabled = false; }
    del.disabled = no.disabled = exp.disabled = word.disabled = false;
    sync();
    toast(ERROR_TEXT[r]);
  };
}
