// Sign-in screen of the web build (full screen, same look as the subject start screen), the
// "content did not load" screen, and the personal code helpers shared with the Account panel.
import { ERROR_TEXT, login, register } from "./api";
import { esc, toast } from "../ui/dom";

export const CODE_KEY = "quizWeb.code";
const CODE_FILE = "quizzario-codice.txt";

function safeStorage(): Storage | null { try { return window.localStorage; } catch (e) { return null; } }

export function storedCode(): string | null {
  try { return safeStorage()?.getItem(CODE_KEY) ?? null; } catch (e) { return null; }
}

/** Called by main-web.ts after checkOwner, which would clear a code saved earlier for a new account. */
export function saveCode(code: string): void {
  try { safeStorage()?.setItem(CODE_KEY, code); } catch (e) { /* blocked: the user still sees it once */ }
}

/** Copies the code; if the clipboard refuses, selects it on screen (`el`) so it can be copied by hand. */
export async function copyCode(code: string, el: HTMLElement): Promise<void> {
  try {
    await navigator.clipboard.writeText(code);
    toast("Codice copiato");
  } catch (e) {
    const r = document.createRange(); r.selectNodeContents(el);
    const sel = window.getSelection(); sel?.removeAllRanges(); sel?.addRange(r);
  }
}

export function downloadFile(name: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCode(code: string): void { downloadFile(CODE_FILE, code + "\n", "text/plain"); }

function screen(id: string, inner: string): HTMLElement {
  document.getElementById(id)?.remove();
  const sec = document.createElement("section");
  sec.className = "subj-start"; sec.id = id;
  sec.innerHTML = `<div class="subj-start-in">${inner}</div>`;
  document.body.appendChild(sec);
  return sec;
}

export const LEGAL_LINKS = `<p class="gate-links"><a href="/privacy">Privacy</a> · <a href="/termini">Termini</a> · <a href="/crediti">Crediti</a></p>`;

/** Shows the sign-in screen; resolves with the personal code when there is a session (login, or
 *  registration with the invite). The caller saves the code (saveCode) after checkOwner. */
export function showGate(o: { invite: string | null; expired?: boolean }): Promise<string> {
  const sec = screen("gate",
    (o.expired ? `<p class="gate-expired">La sessione è scaduta: entra di nuovo con il tuo codice.</p>` : "") +
    `<h1 id="gateT">Quizzario</h1>
    <p class="sub">App di studio per gli esami della classe: quiz, corso ed esercizi.</p>
    <p class="sub">Per entrare serve il tuo codice personale.</p>
    <form class="gate-form" id="gateForm" novalidate>
      <label for="gateCode">Il tuo codice</label>
      <input id="gateCode" class="mono" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="QR-XXXX-XXXX-XXXX">
      <button class="btn primary" type="submit" id="gateIn">Entra</button>
      <p class="gate-err" id="gateErr" role="alert"></p>
    </form>` +
    (o.invite ? `<div class="gate-invite"><p>Hai un invito?</p><button class="btn" type="button" id="gateReg">Registrati</button></div>` : "") +
    LEGAL_LINKS);
  sec.setAttribute("aria-labelledby", "gateT");
  // Keyboard and screen readers must not reach the page under it: the running app (a reload
  // follows) or, on a fresh start, the still empty static page (until the gate closes).
  const under = [...document.body.children].filter(el => el !== sec && !(el as HTMLElement).inert) as HTMLElement[];
  for (const el of under) el.inert = true;
  const close = () => { sec.remove(); if (!o.expired) for (const el of under) el.inert = false; };
  const q = <T extends HTMLElement>(sel: string) => sec.querySelector<T>(sel)!;
  const err = q<HTMLElement>("#gateErr");
  const buttons = () => [...sec.querySelectorAll<HTMLButtonElement>("button")];
  const busy = (b: boolean) => buttons().forEach(x => { x.disabled = b; });

  return new Promise(resolve => {
    q<HTMLFormElement>("#gateForm").onsubmit = async e => {
      e.preventDefault();
      const code = q<HTMLInputElement>("#gateCode").value.trim();
      if (!code) { err.textContent = ERROR_TEXT.invalid_code; return; }
      err.textContent = ""; busy(true);
      const r = await login(code);
      busy(false);
      if (!r.ok) { err.textContent = ERROR_TEXT[r.error]; return; }
      close();
      resolve(code.toUpperCase());
    };
    const reg = sec.querySelector<HTMLButtonElement>("#gateReg");
    if (reg && o.invite) {
      const invite = o.invite;
      reg.onclick = async () => {
        err.textContent = ""; busy(true);
        const r = await register(invite);
        busy(false);
        if (!r.ok) { err.textContent = ERROR_TEXT[r.error]; return; }
        const code = r.value.code;
        showNewCode(sec, code, () => { close(); resolve(code); });
      };
    }
  });
}

/** After registration: the new code, once, with ways to keep it. */
function showNewCode(sec: HTMLElement, code: string, done: () => void): void {
  sec.querySelector(".subj-start-in")!.innerHTML =
    `<h1 id="gateT">Quizzario</h1>
    <p class="sub">Questo è il tuo codice personale</p>
    <p class="mono gate-code" id="gateNew">${esc(code)}</p>
    <p class="note">Serve per entrare dagli altri dispositivi e non si può recuperare: salvalo adesso.</p>
    <div class="row gate-row">
      <button class="btn" type="button" id="gateCopy">Copia</button>
      <button class="btn" type="button" id="gateDl">Scarica come file</button>
    </div>
    <button class="btn primary gate-go" type="button" id="gateGo">Ho salvato il codice, continua</button>` + LEGAL_LINKS;
  const q = (id: string) => sec.querySelector<HTMLElement>("#" + id)!;
  q("gateCopy").onclick = () => { void copyCode(code, q("gateNew")); };
  q("gateDl").onclick = () => downloadCode(code);
  q("gateGo").onclick = done;
  q("gateGo").focus();
}

const LOAD_ERROR = "Non riesco a scaricare i contenuti. Controlla la connessione e riprova.";

/** The content (or the session check) did not arrive: resolves when "Riprova" is tapped.
 *  `text`: what went wrong, when it is not the connection. */
export function showLoadError(text: string = LOAD_ERROR): Promise<void> {
  const sec = screen("loadErr",
    `<h1>Quizzario</h1>
    <p class="sub" role="alert">${esc(text)}</p>
    <button class="btn primary gate-go" type="button" id="loadRetry">Riprova</button>`);
  return new Promise(resolve => {
    sec.querySelector<HTMLElement>("#loadRetry")!.onclick = () => { sec.remove(); resolve(); };
  });
}
