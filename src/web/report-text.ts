// Texts of index.html that speak of Claude, replaced at start-up in the web build only: there a
// report stays in the user's own progress and nobody reads it (B15). index.html stays as it is,
// so the claude.ai build keeps its texts byte for byte.

// Same address as CONTACT_EMAIL in dev/legal-pages.mjs, which the bundle cannot import (it reads
// files with node:fs); tests/unit/web.test.ts checks that the two match.
export const REPORT_INFO = "Resta salvata nei tuoi progressi, la vedi solo tu. Per farla correggere scrivi a filippo.taddei.dev@gmail.com.";
export const SUMMARY_BUTTON = "Copia il riepilogo";

export function setWebTexts(doc: Pick<Document, "getElementById" | "querySelector">): void {
  const button = doc.getElementById("report");
  if (button) button.textContent = SUMMARY_BUTTON;
  const info = doc.querySelector("#qrep .rep-i");
  if (info) info.textContent = REPORT_INFO;
}

// The summary-copied toast (src/ui/home.ts) tells the user to paste into the chat: true only on claude.ai.
// home.ts is shared with the claude.ai build, whose bundle must not change, so the web build rewrites the
// toast when it appears. The sentence below is the claude.ai one, matched exactly.
export const TOAST_CLAUDE = "Riepilogo copiato: incollalo nella chat";
export const TOAST_WEB = "Riepilogo copiato negli appunti";

/** Rewrites the claude.ai toast text inside a node that was just added. */
export function fixToast(node: Node): void {
  if (node.nodeType === 1 && (node as Element).classList.contains("toast") && node.textContent === TOAST_CLAUDE) node.textContent = TOAST_WEB;
}

/** Watches the body for toasts. Returns the observer (tests disconnect it). */
export function watchToasts(doc: Pick<Document, "body">): MutationObserver {
  const mo = new MutationObserver(list => { for (const m of list) m.addedNodes.forEach(fixToast); });
  mo.observe(doc.body, { childList: true });
  return mo;
}
