// Quiz side (6.6c): question grid (PC) and the theory of the current question
// (PC: right column, open once answered; phone: sheet over the quiz). Never during a simulation.
import type { Quiz } from "../../shared/content-types";
import { sectionBlocks } from "../core/theory";
import { quizTheory } from "./data";
import { hasVisual, visualKind } from "./visual";
import { MPT } from "./mappa";
import { $, rich } from "./dom";
import { coBlock, openCorso } from "./corso";
import { R, goTo } from "./quiz";

/** Theory opened by hand for this quiz number (phone sheet, or PC before answering). */
let openFor: number | null = null;

export function theoryHTML(q: Quiz): string {
  const t = quizTheory(q);
  if (!t) return "";
  const { ch, k } = t;
  const head = k === null ? ch.t : String(ch.body[k][1]);
  const body = k === null ? `<p>${rich(ch.sum)}</p>` : sectionBlocks(ch, k).map(coBlock).join("");
  return `<div class="qz-thhead"><div><small>Teoria · capitolo ${ch.n}</small><h3>${rich(head)}</h3></div>` +
    `<button type="button" class="ghost qz-thx" data-thclose aria-label="Chiudi la teoria">✕</button></div>` +
    `<div class="qz-thbody">${body}</div>` +
    `<div class="qz-thgo"><button type="button" class="btn" data-co="${ch.id}" data-sec="${k ?? ""}">${k === null ? `Apri il capitolo ${ch.n}` : `Apri il capitolo ${ch.n} a questa sezione`} →</button>` +
    (q.sc && hasVisual(q.sc.id) ? `<button type="button" class="btn" data-sc="${q.n}">${visualKind(q.sc.id)}</button>` : "") +
    (q.mp && MPT[q.mp] ? `<button type="button" class="btn" data-mp="${q.mp}">Mappa</button>` : "") + `</div>`;
}

/** Redraws grid and theory for the current question (called by renderQ). */
export function renderSide(): void {
  if (!R) return;
  const run = R, q = run.list[run.i], sim = !!run.opt.sim, a = run.ans[q.n];
  if (openFor !== q.n) openFor = null;
  $("qgridT").textContent = `Domande · ${run.i + 1} di ${run.list.length}`;
  $("qgrid").innerHTML = run.list.map((x, i) => {
    const v = run.ans[x.n];
    const st = v === undefined ? "" : v === null ? "blank" : sim ? "sel" : v === x.a ? "ok" : "ko";
    const can = sim || i <= (run.top || 0);
    return `<button type="button" class="${st}${i === run.i ? " cur" : ""}" data-i="${i}" ${can ? "" : "disabled"} aria-label="Domanda ${i + 1}"${i === run.i ? ' aria-current="true"' : ""}>${i + 1}</button>`;
  }).join("");
  $("qkeyT").hidden = sim;
  const th = $("qth");
  th.hidden = sim;
  $("quiz").classList.toggle("answered", a !== undefined && !sim);
  setOpen(!sim && openFor === q.n);
  if (sim) { th.innerHTML = ""; return; }
  th.innerHTML = `<button type="button" class="btn qz-threveal" data-thopen>Mostra la teoria <kbd>T</kbd></button>` + theoryHTML(q);
}
function setOpen(on: boolean): void {
  $("quiz").classList.toggle("th-open", on);
  $("qveil").hidden = !on;
}
/** T, the Teoria button, ✕ and Escape. */
export function toggleTheory(on?: boolean): void {
  if (!R || R.opt.sim) return;
  const q = R.list[R.i], now = openFor === q.n;
  const want = on ?? !now;
  openFor = want ? q.n : null;
  setOpen(want);
}

export function initQuizSide(): void {
  $("qgrid").addEventListener("click", e => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-i]");
    if (b && !b.disabled) goTo(+b.dataset.i!);
  });
  $("qveil").onclick = () => toggleTheory(false);
  $("quiz").addEventListener("click", e => {
    const t = e.target as HTMLElement;
    if (t.closest("[data-thopen]")) toggleTheory(true);
    else if (t.closest("[data-thclose]")) toggleTheory(false);
    else {
      const co = t.closest<HTMLElement>("#qth [data-co]");
      if (co) { toggleTheory(false); openCorso(co.dataset.co!, co.dataset.sec ? +co.dataset.sec : null, true); }
    }
  });
}
