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
