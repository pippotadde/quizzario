// Which subject the app shows: the saved choice, or a start screen the first time.
import { SUBJECTS, isSubjectId, type Subject, type SubjectId } from "../../shared/subjects";
import { contentFor, hasContent } from "../content";
import { $, esc } from "./dom";

export const CHOICE = "quizApp.subject";

function safeStorage(): Storage | null { try { return window.localStorage; } catch (e) { return null; } }

/** The saved subject if it is a valid id; null when there is none (missing, garbage or storage blocked). */
export function resolveSubject(storage: Storage | null): SubjectId | null {
  let id: string | null = null;
  try { id = storage ? storage.getItem(CHOICE) : null; } catch (e) {}
  return isSubjectId(id) ? id : null;
}

export function saveChoice(id: SubjectId): void {
  try { safeStorage()?.setItem(CHOICE, id); } catch (e) { /* blocked: this session only */ }
}

/** One button per subject, for the start screen and the sheet in Oggi. The quiz count only where the content is available. */
export function subjectButtons(cur: SubjectId | null): string {
  return (Object.values(SUBJECTS) as Subject[]).map(s => {
    const n = hasContent(s.id) ? contentFor(s.id).quiz.length : -1;
    const count = n < 0 ? "" : n ? n + " quiz" : "quiz in preparazione";
    return `<button type="button" data-subj="${s.id}" aria-current="${s.id === cur}"><b>${esc(s.name)}</b><small>${count}${s.id === cur ? " · quella aperta ora" : ""}</small></button>`;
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

let picked: Promise<SubjectId> | null = null;

/** The subject to show: the saved choice, or the start screen. Remembers the result: later calls never ask again. */
export function pickSubject(): Promise<SubjectId> {
  return picked ??= (async () => resolveSubject(safeStorage()) ?? await chooseAtStart())();
}
