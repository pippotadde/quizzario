// The subject the app shows (Reti or Fisica 2): chosen on a start screen the first time, saved in this browser,
// changed from Oggi. Read once at start-up: changing it reloads the page, so every module sees one fixed SUBJECT.
import { SUBJECTS, isSubjectId, type Subject, type SubjectId } from "../../shared/subjects";
import { contentFor } from "../content";
import { $, esc } from "./dom";

const CHOICE = "quizApp.subject";

function safeStorage(): Storage | null { try { return window.localStorage; } catch (e) { return null; } }

/** The saved subject if it is a valid id; null when there is none (missing, garbage or storage blocked). */
export function resolveSubject(storage: Storage | null): SubjectId | null {
  let id: string | null = null;
  try { id = storage ? storage.getItem(CHOICE) : null; } catch (e) {}
  return isSubjectId(id) ? id : null;
}

function saveChoice(id: SubjectId): void {
  try { safeStorage()?.setItem(CHOICE, id); } catch (e) { /* blocked: this session only */ }
}

/** Saves the choice and reloads the page with the new subject. */
export function switchSubject(id: SubjectId): void {
  saveChoice(id);
  location.reload();
}

/** One button per subject, for the start screen and the sheet in Oggi. */
function subjectButtons(cur: SubjectId | null): string {
  return (Object.values(SUBJECTS) as Subject[]).map(s => {
    const n = contentFor(s.id).quiz.length;
    return `<button type="button" data-subj="${s.id}" aria-current="${s.id === cur}"><b>${esc(s.name)}</b><small>${n ? n + " quiz" : "quiz in preparazione"}${s.id === cur ? " · quella aperta ora" : ""}</small></button>`;
  }).join("");
}

/** Start screen with no saved choice: waits for a tap, saves it (if storage allows) and resolves with it. */
function chooseAtStart(): Promise<SubjectId> {
  document.title = "Quizzario";
  $("subjStartList").innerHTML = subjectButtons(null);
  $("subjStart").hidden = false;
  return new Promise(resolve => {
    $("subjStartList").querySelectorAll<HTMLElement>("[data-subj]").forEach(b => b.onclick = () => {
      const id = b.dataset.subj;
      if (!isSubjectId(id)) return;
      saveChoice(id);
      $("subjStart").hidden = true;
      resolve(id);
    });
  });
}

// Top-level await: no module that reads SUBJECT (content, store, screens) runs before a subject is known.
export const SUBJECT: Subject = SUBJECTS[resolveSubject(safeStorage()) ?? await chooseAtStart()];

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
