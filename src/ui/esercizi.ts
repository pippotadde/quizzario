// «Esercizi» (Fisica 2 only): the class exercises of the slides, a list grouped by deck and one page per exercise.
// Fast path first: statement, result boxes and the three helps are visible at once; nothing forces the steps.
import type { Deck, Exercise, ExPart } from "../../shared/content-types";
import type { ExResult } from "../../shared/state";
import { checkNum } from "../../shared/exercise";
import { EX_LIST } from "../../content/fisica2/esercizi";
import { EXERCISES } from "./data";
import { exMark, markExercise } from "./store";
import { $, esc, rich } from "./dom";
import { coBlock, coMd } from "./corso";
import { renderHome } from "./home";
import { show } from "./nav";
import { SUBJECT } from "./subject";
import { EX_FIGS } from "./figures/ex/index";

export const DECK_NAME: Record<Deck, string> = { "3.2": "Elettrostatica", "4.2": "Magnetostatica", "5.2": "Elettrodinamica", "6.2": "Onde elettromagnetiche" };
type Mark = Exclude<ExResult, "">;
const MARKS: Mark[] = ["solo", "aiuto", "rifare"];
const MARK_CHIP: Record<Mark, string> = { solo: "Fatto da solo ✓", aiuto: "Con aiuto", rifare: "Da rifare" };
const MARK_BTN: Record<Mark, string> = { solo: "Fatto da solo", aiuto: "Con aiuto", rifare: "Da rifare" };
export type ExFilter = "all" | "todo" | "redo";
const FILTERS: [ExFilter, string][] = [["all", "Tutti"], ["todo", "Da fare"], ["redo", "Da rifare"]];

/** Exercise shown (null = the list). */
export let exCur: string | null = null;
let filter: ExFilter = "all";
/** Steps revealed on the open exercise. */
let shown = 0;

const exById = (id: string): Exercise | undefined => EXERCISES.find(e => e.id === id);
const chip = (m: ExResult): string => m ? `<span class="ex-chip ${m}">${MARK_CHIP[m]}</span>` : "";
const isDone = (m: ExResult): boolean => m === "solo" || m === "aiuto";
/** Counts on all the agreed exercises (EX_LIST), written or not yet. */
export function exCounts(): { redo: number; done: number; total: number } {
  const ids = Object.values(EX_LIST).flat();
  return { redo: ids.filter(id => exMark(id) === "rifare").length, done: ids.filter(id => isDone(exMark(id))).length, total: ids.length };
}
/** Written exercises of a course chapter. */
export const exOfChapter = (ch: string): Exercise[] => EXERCISES.filter(e => e.ch === ch);

/** Opens the list (id null or unknown) or one exercise. The list can be filtered or scrolled to a deck. */
export function openEsercizi(id: string | null, opt: { filter?: ExFilter; deck?: Deck } = {}): void {
  const e = id ? exById(id) : undefined, from = exCur;
  exCur = e ? e.id : null;
  if (opt.filter) filter = opt.filter;
  show("esercizi");
  if (e) { renderExercise(e); return; }
  renderList();
  const to = opt.deck ? document.querySelector(`#exBody .ex-deck[data-deck="${opt.deck}"]`)
    : from ? document.querySelector(`#exBody .ex-row[data-ex="${CSS.escape(from)}"]`) : null;
  to?.scrollIntoView({ block: opt.deck ? "start" : "center" });
}

/* ---------- list ---------- */
function keep(id: string): boolean {
  const m = exMark(id);
  return filter === "all" || (filter === "redo" ? m === "rifare" : !!exById(id) && m === "");
}
function row(id: string): string {
  const e = exById(id);
  return `<button type="button" class="ex-row" data-ex="${esc(id)}" ${e ? "" : "disabled"}><span class="tx">Problema <b>${esc(id)}</b> · ${e ? rich(e.t) : "in preparazione"}</span>${chip(exMark(id))}</button>`;
}
function renderList(): void {
  const { redo, done, total } = exCounts(), ready = Object.values(EX_LIST).flat().filter(id => exById(id)).length;
  let h = `<h1>Esercizi d'aula</h1><p class="sub">I problemi svolti dal prof in aula. All'esame ne esce uno da svolgere, senza calcolatrice: prova prima da solo, poi controlla il risultato.</p>` +
    `<p class="ex-count">${ready} ${ready === 1 ? "pronto" : "pronti"} su ${total} · ${done} ${done === 1 ? "fatto" : "fatti"} · ${redo} da rifare</p>` +
    `<div class="ex-filt" role="group" aria-label="Quali esercizi">${FILTERS.map(([f, t]) => `<button type="button" data-f="${f}" aria-pressed="${f === filter}">${t}</button>`).join("")}</div>`;
  let any = false;
  for (const d of Object.keys(EX_LIST) as Deck[]) {
    const ids = EX_LIST[d].filter(keep);
    if (!ids.length) continue;
    any = true;
    h += `<section class="ex-deck" data-deck="${d}"><h2>${DECK_NAME[d]} (slide ${d})</h2><div class="ex-list">${ids.map(row).join("")}</div></section>`;
  }
  if (!any) h += `<p class="note">${filter === "redo" ? "Nessun esercizio da rifare." : "Hai fatto tutti gli esercizi pronti."}</p>`;
  $("exBody").innerHTML = h;
  $("exBody").querySelectorAll<HTMLElement>("[data-f]").forEach(b => b.onclick = () => { filter = b.dataset.f as ExFilter; renderList(); });
  $("exBody").querySelectorAll<HTMLElement>("[data-ex]").forEach(b => b.onclick = () => openEsercizi(b.dataset.ex!));
}

/* ---------- one exercise ---------- */
function partHtml(p: ExPart): string {
  const unit = p.unit.trim(), lab = `Risultato (${p.k})${unit ? " in " + unit : ""}`;
  const head = `<p class="ex-pq"><b>(${esc(p.k)})</b> ${coMd(p.q)}</p>`;
  if (p.ans === null) return `<div class="ex-part" data-k="${esc(p.k)}">${head}<button type="button" class="btn" data-see>Vedi il risultato</button>` +
    `<div class="ex-fb" hidden><div class="ex-res">${rich(p.show)}</div><div class="ex-self" role="group" aria-label="Il risultato ti torna?"><span>Ti torna con il tuo?</span>` +
    `<button type="button" class="btn" data-self="ok" aria-pressed="false">Mi torna</button><button type="button" class="btn" data-self="ko" aria-pressed="false">Non mi torna</button></div><p class="ex-selfnote" role="status"></p></div></div>`;
  return `<div class="ex-part" data-k="${esc(p.k)}">${head}<div class="ex-inrow"><input class="ex-in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="es. 4,5·10^4" aria-label="${esc(lab)}">` +
    (unit ? `<span class="ex-unit">${rich(unit)}</span>` : "") + `<button type="button" class="btn primary" data-check>Controlla</button></div><div class="ex-fb" role="status"></div></div>`;
}
function feedback(p: ExPart, input: string): string {
  const c = checkNum(input, p.ans!, p.tol);
  if (c.kind === "nan") return `<p class="ex-ko">Scrivi un numero, ad esempio 4,5·10^4</p>`;
  if (c.kind === "ok") return `<p class="ex-ok">✓ Giusto</p><div class="ex-res">${rich(p.show)}</div>`;
  const tip = c.hint === "pow10" ? ": controlla le potenze di 10" : c.hint === "sign" ? ": controlla il segno" : "";
  // a percentage only while it means something: past 100 % (e.g. «1» for 10⁻⁶ J gave «30864098 %») just say «molto»
  const off = !Number.isFinite(c.off) || c.off > 1 ? ", sei molto lontano" : `, sei lontano del ${Math.round(c.off * 100)} %`;
  return `<p class="ex-ko">✗ Sbagliato${off}${tip}</p><p class="ex-again">Riprova, oppure apri l'indizio qui sotto.</p>`;
}
function stepHtml(e: Exercise, i: number): string {
  const s = e.steps[i];
  return `<li class="ex-step"><h3><span class="n">Passo ${i + 1}</span>${rich(s.t)}</h3>${s.body.map((b, k) => coBlock(b, k)).join("")}` +
    `<details class="ex-why"><summary>Perché?</summary><ul>${s.why.map(w => `<li>${coMd(w)}</li>`).join("")}</ul></details></li>`;
}
function renderExercise(e: Exercise): void {
  shown = 0;
  const fig = e.fig ? EX_FIGS[e.fig] : undefined, n = e.steps.length;
  $("exBody").innerHTML = `<article class="ex-page">` +
    `<div class="ex-head"><h1>Problema ${esc(e.id)}&nbsp;· ${DECK_NAME[e.deck]}</h1>${chip(exMark(e.id))}</div><p class="sub">${rich(e.t)}</p>` +
    `<div class="ex-q">${coMd(e.q)}</div>` +
    (fig ? `<figure class="ex-fig">${fig.svg()}<figcaption>${esc(fig.cap)}</figcaption></figure>` : "") +
    `<div class="ex-parts">${e.parts.map(partHtml).join("")}</div>` +
    `<div class="ex-help"><button type="button" class="btn" data-h="hint" aria-expanded="false">Indizio</button>` +
    `<button type="button" class="btn" data-h="step">Passo per passo</button><button type="button" class="btn" data-h="all">Mostra tutta la soluzione</button></div>` +
    `<div class="co-box tip ex-hint" hidden><span class="lab">Indizio</span>${coMd(e.hint)}</div>` +
    `<ol class="ex-steps"></ol><p class="ex-src" hidden>${esc(e.src)}</p>` +
    `<div class="ex-mark"><span class="lab" id="exMarkT">Com'è andata?</span><div class="ex-markb" role="group" aria-labelledby="exMarkT">` +
    MARKS.map(m => `<button type="button" class="btn" data-r="${m}" aria-pressed="${exMark(e.id) === m}">${MARK_BTN[m]}</button>`).join("") + `</div></div></article>`;
  const B = $("exBody");
  e.parts.forEach(p => {
    const box = B.querySelector<HTMLElement>(`.ex-part[data-k="${CSS.escape(p.k)}"]`)!, fb = box.querySelector<HTMLElement>(".ex-fb")!;
    if (p.ans === null) {
      const see = box.querySelector<HTMLElement>("[data-see]")!;
      see.onclick = () => { see.hidden = true; fb.hidden = false; };
      box.querySelectorAll<HTMLElement>("[data-self]").forEach(b => b.onclick = () => {
        box.querySelectorAll<HTMLElement>("[data-self]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        box.querySelector<HTMLElement>(".ex-selfnote")!.textContent = b.dataset.self === "ok" ? "Bene. In fondo segna com'è andata." : "Apri «Passo per passo» qui sotto e cerca dove il tuo conto si stacca.";
      });
      return;
    }
    const inp = box.querySelector<HTMLInputElement>(".ex-in")!;
    const check = () => { fb.innerHTML = feedback(p, inp.value); };
    box.querySelector<HTMLElement>("[data-check]")!.onclick = check;
    inp.onkeydown = ev => { if (ev.key === "Enter") { ev.preventDefault(); check(); } };
  });
  const hintBtn = B.querySelector<HTMLElement>('[data-h="hint"]')!, stepBtn = B.querySelector<HTMLElement>('[data-h="step"]')!, allBtn = B.querySelector<HTMLElement>('[data-h="all"]')!;
  const hint = B.querySelector<HTMLElement>(".ex-hint")!, list = B.querySelector<HTMLElement>(".ex-steps")!;
  hintBtn.onclick = () => { hint.hidden = !hint.hidden; hintBtn.setAttribute("aria-expanded", String(!hint.hidden)); };
  const reveal = (upTo: number) => {
    const first = shown;
    while (shown < Math.min(upTo, n)) list.insertAdjacentHTML("beforeend", stepHtml(e, shown++));
    stepBtn.textContent = `Passo successivo (${shown + 1} di ${n})`;
    stepBtn.hidden = allBtn.hidden = shown >= n; // everything shown: only «Indizio» stays
    B.querySelector<HTMLElement>(".ex-src")!.hidden = shown === 0;
    list.children[first]?.scrollIntoView({ block: "nearest" });
  };
  stepBtn.onclick = () => reveal(shown + 1);
  allBtn.onclick = () => reveal(n);
  B.querySelectorAll<HTMLElement>("[data-r]").forEach(b => b.onclick = () => {
    const r = b.dataset.r as Mark, now: ExResult = exMark(e.id) === r ? "" : r;
    markExercise(e.id, now);
    B.querySelectorAll<HTMLElement>("[data-r]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.r === now)));
    B.querySelector(".ex-head .ex-chip")?.remove();
    B.querySelector(".ex-head")!.insertAdjacentHTML("beforeend", chip(now));
  });
}

/** Wiring done once at start-up (called by main-claude.ts). */
export function initEsercizi() {
  $("exOpen").hidden = !SUBJECT.hasExercises;
  $("exOpen").onclick = () => openEsercizi(null, { filter: "all" });
  $("exBack").onclick = () => { if (exCur) openEsercizi(null); else { show("home"); renderHome(); } };
}
