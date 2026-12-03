// The subject the app shows (Reti or Fisica 2): chosen on a start screen the first time, saved in this browser,
// changed from Oggi. Read once at start-up: changing it reloads the page, so every module sees one fixed SUBJECT.
import { SUBJECTS, isSubjectId, type Subject, type SubjectId } from "../../shared/subjects";
import { $ } from "./dom";
import { pickSubject, resolveSubject, saveChoice, subjectButtons } from "./subject-pick";

export { resolveSubject };

/** Saves the choice and reloads the page with the new subject. */
export function switchSubject(id: SubjectId): void {
  saveChoice(id);
  location.reload();
}

// Top-level await: no module that reads SUBJECT (content, store, screens) runs before a subject is known.
export const SUBJECT: Subject = SUBJECTS[await pickSubject()];

/* ---------- switcher in Oggi: «Materia · Reti ▸» opens a small sheet with the subjects ---------- */
function sheetOpen(on: boolean): void {
  $("subjSheet").hidden = !on; $("subjVeil").hidden = !on;
  $("subjBtn").setAttribute("aria-expanded", String(on));
  if (on) $("subjList").querySelector<HTMLElement>('[aria-current="true"]')?.focus(); else $("subjBtn").focus();
}

/** Wiring done once at start-up (called by main-claude.ts): subject name in title and header, switcher. */
export function initSubject() {
  const title = "Quizzario " + SUBJECT.name;
  document.title = title;
  document.documentElement.dataset.subject = SUBJECT.id;
  document.querySelectorAll("[data-subj-title]").forEach(el => { el.textContent = title; });
  $("subjName").textContent = SUBJECT.name;
  $("subjList").innerHTML = subjectButtons(SUBJECT.id);
  $("subjList").querySelectorAll<HTMLElement>("[data-subj]").forEach(b => b.onclick = () => {
    const id = b.dataset.subj;
    if (!isSubjectId(id) || id === SUBJECT.id) { sheetOpen(false); return; }
    switchSubject(id);
  });
  $("subjBtn").onclick = () => sheetOpen(true);
  $("subjClose").onclick = $("subjVeil").onclick = () => sheetOpen(false);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("subjSheet").hidden) sheetOpen(false); });
}
