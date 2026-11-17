import type { OptionKey, Quiz } from "../../shared/content-types";
import type { ReportKind } from "../../shared/state";
import { hasVisual, visualTitle } from "./visual";
import { shuffle } from "../core/random";
import { score, scoreWith, projectToExam } from "../core/score";
import type { ExamRules } from "../../shared/subjects";
import { TOPICS, BY } from "./data";
import { SUBJECT } from "./subject";
import { save, hist, isSaved, markSaved, recordOne, addRun, report, reportOf } from "./store";
import { $, esc, fmt, rich } from "./dom";
import { renderHome } from "./home";
import { MPT } from "./mappa";
import { show } from "./nav";
import { renderSide, toggleTheory } from "./quizside";
import { coBackToTry } from "./corso";

/* ---------- quiz session ---------- */
export interface RunOpt {
  label: string;
  /** Simulation number, or "corso" for the exam-like course checkpoint. */
  sim?: number | "corso";
  /** Time limit. */
  seconds?: number;
  /** "Prova subito": the chapter section to go back to from the results. */
  back?: { co: string; sec: number };
  /** Exam rules of the subject (Fisica 2 simulation): scoring, pass mark and results text. Reti never sets it. */
  exam?: ExamRules;
}
/** The quiz being played (kept after the end for the results and "Rifai gli sbagliati"). */
export interface QuizRun {
  list: Quiz[];
  i: number;
  /** Answer per quiz number; null = left blank on purpose. */
  ans: Record<number, OptionKey | null>;
  opt: RunOpt;
  t0: number;
  deadline: number;
  /** Furthest question reached. */
  top?: number;
  over?: boolean;
}
export let R: QuizRun | null = null;
export let timerId: ReturnType<typeof setInterval> | undefined;
/** The current run; only called while a quiz screen is in use. */
function run(): QuizRun {
  if (!R) throw new Error("no quiz in progress");
  return R;
}
const isOpt = (q: Quiz, k: string): k is OptionKey => k in q.o;
export function start(list: Quiz[], opt: RunOpt): void {
  if (!list.length) return;
  R = { list, i: 0, ans: {}, opt, t0: Date.now(), deadline: opt.seconds ? Date.now() + opt.seconds * 1000 : 0 };
  $("quitConfirm").hidden = true;
  show("quiz"); renderQ();
  clearInterval(timerId);
  if (R.deadline) timerId = setInterval(tick, 1000);
}
export function tick(): void {
  const R = run();
  const left = Math.max(0, Math.round((R.deadline - Date.now()) / 1000));
  $("qright").innerHTML = `<span class="timer ${left < 300 ? "low" : ""}">⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}</span>`;
  if (!left) { clearInterval(timerId); finish(); }
}
export function renderQ(): void {
  const R = run();
  const q = R.list[R.i], a = R.ans[q.n], sim = !!R.opt.sim, answered = a !== undefined;
  R.top = Math.max(R.top || 0, R.i); // furthest question reached
  $("qpos").textContent = `${R.i + 1} / ${R.list.length}`;
  if (!R.deadline) {
    const g = Object.entries(R.ans).filter(([n, v]) => v === BY[n].a).length, w = Object.entries(R.ans).filter(([n, v]) => v && v !== BY[n].a).length;
    $("qright").textContent = `${fmt(g - w / 3)} pt`;
  } else tick();
  $("qbar").style.width = (R.i / R.list.length * 100) + "%";
  const h = hist(q.n);
  $("qmeta").innerHTML = `<span class="tag">Es. ${q.n}</span><span class="tag acc">${rich(TOPICS[q.t][0])}</span>` +
    (q.ex ? `<span class="tag acc">${q.ex === "esame" ? "Uscita all'esame" : "Esame " + q.ex}</span>` : "") +
    (q.v === 1 ? `<span class="tag warn">risposta da verificare</span>` : q.v === 2 ? `<span class="tag warn">risposta non verificata</span>` : "") +
    (h && !sim ? `<span class="tag">già visto ${h.ok + h.ko}× · ${h.last === "ok" ? "giusto" : "sbagliato"} l'ultima volta</span>` : "") +
    (sim ? "" : `<button type="button" class="tag thbtn" data-thopen>Teoria</button>`) +
    `<button type="button" class="tag star" id="star" aria-pressed="${isSaved(q.n)}">${isSaved(q.n) ? "★ Salvato" : "☆ Salva"}</button>` +
    (sim ? "" : `<button type="button" class="tag star rpbtn" id="rpOpen" aria-pressed="${!!reportOf(q.n)}" aria-expanded="false" aria-controls="qrep">${reportOf(q.n) ? "⚑ Segnalata" : "⚑ Segnala"}</button>`);
  repClose();
  if (!sim) $("rpOpen").onclick = () => ($("qrep").hidden ? repOpen(q.n) : repClose());
  $("star").onclick = () => {
    const on = !isSaved(q.n);
    markSaved(q.n, on);
    $("star").setAttribute("aria-pressed", String(on)); $("star").textContent = on ? "★ Salvato" : "☆ Salva";
  };
  $("qtext").innerHTML = rich(q.q);
  const reveal = answered && !sim;
  $("qchoices").innerHTML = Object.entries(q.o).map(([k, v]) => {
    let cls = "";
    if (reveal) cls = k === q.a ? "right" : (k === a ? "wrong" : "");
    else if (answered && k === a) cls = "sel";
    return `<button type="button" class="choice ${cls}" data-k="${k}" ${reveal ? "disabled" : ""}><span class="l">${k}</span><span>${rich(v)}</span></button>`;
  }).join("");
  $("qchoices").querySelectorAll<HTMLElement>(".choice").forEach(b => b.onclick = () => answer(b.dataset.k as OptionKey));
  $("qafter").innerHTML = reveal ? verdictHTML(q, a) : "";
  const sol = $("qafter").querySelector<HTMLElement>("[data-sol]");
  if (sol) sol.onclick = () => { $("qafter").querySelector<HTMLElement>(".sols")!.hidden = false; sol.remove(); };
  $("skip").hidden = answered && !sim;
  $("skip").textContent = sim && answered ? "Togli la risposta" : "Lascia in bianco";
  $("next").hidden = !(answered || sim);
  $("next").textContent = R.i < R.list.length - 1 ? "Successiva →" : sim ? "Consegna" : "Vedi il risultato";
  $<HTMLButtonElement>("prev").disabled = R.i === 0;
  renderSide();
}
/* ---------- "Segnala domanda": the report form under the tags ---------- */
let repKind: ReportKind = "";
function repPick(k: ReportKind): void {
  repKind = k;
  $("qrep").querySelectorAll<HTMLElement>("[data-rk]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.rk === k)));
  $<HTMLButtonElement>("qrepSend").disabled = !k;
}
function repOpen(n: number): void {
  const r = reportOf(n);
  repPick(r ? r.k : "");
  $<HTMLTextAreaElement>("qrepNote").value = r ? r.note : "";
  $("qrepSend").textContent = r ? "Aggiorna" : "Segnala";
  $("qrepDel").hidden = !r;
  $("qrep").hidden = false;
  $("rpOpen").setAttribute("aria-expanded", "true");
  $<HTMLElement>("qrep").querySelector<HTMLElement>("[data-rk]")!.focus();
}
function repClose(): void {
  $("qrep").hidden = true;
  const b = document.getElementById("rpOpen");
  if (b) b.setAttribute("aria-expanded", "false");
}
function repDone(n: number): void {
  const r = reportOf(n), b = $("rpOpen");
  b.setAttribute("aria-pressed", String(!!r)); b.textContent = r ? "⚑ Segnalata" : "⚑ Segnala";
  repClose(); b.focus();
}
function initReport(): void {
  const cur = (): number => { const R = run(); return R.list[R.i].n; };
  $("qrep").querySelectorAll<HTMLElement>("[data-rk]").forEach(b => b.onclick = () => repPick(b.dataset.rk as ReportKind));
  $("qrep").onsubmit = e => { e.preventDefault(); if (!repKind) return; report(cur(), repKind, $<HTMLTextAreaElement>("qrepNote").value); repDone(cur()); };
  $("qrepNo").onclick = () => { repClose(); $("rpOpen").focus(); };
  $("qrepDel").onclick = () => { report(cur(), "", ""); repDone(cur()); };
}

/** Exam rules for runs that carry none of their own: null for Reti (its scoring is the original one). */
const subjectRules = (): ExamRules | null => SUBJECT.id === "reti" ? null : SUBJECT.exam;
const signed = (x: number): string => fmt(x).replace("-", "−");
export function verdictHTML(q: Quiz, a: OptionKey | null): string {
  const cls = !a ? "skip" : a === q.a ? "ok" : "ko";
  const sr = subjectRules();
  const txt = !a ? `In bianco · la risposta giusta è ${q.a}` : a === q.a ? `Giusto · ${sr ? "+" + fmt(sr.right) : "+1"}` : `Sbagliato · ${sr ? signed(sr.wrong) : "−⅓"} · la risposta giusta è ${q.a}`;
  return `<div class="verdict ${cls}"><span>${txt}</span>${q.e || q.c || q.x ? `<button type="button" class="btn" data-sol>Mostra la spiegazione</button>` : ""}</div>` +
    `<div class="sols" hidden>${solHTML(q, a)}</div>`;
}
export function whyHTML(q: Quiz, a: OptionKey | null | undefined): string {
  if (!q.x) return "";
  const [yes, no] = q.ng || ["Perché sì", "Perché no"];
  const keys = [q.a, ...(Object.keys(q.o) as OptionKey[]).filter(k => k !== q.a)];
  return `<div class="expl why"><h4>Opzione per opzione</h4>` + keys.map(k => {
    const ok = k === q.a, mine = k === a;
    return `<div class="wy ${ok ? "yes" : "no"} ${mine ? "mine" : ""}"><div class="wh"><span class="l">${k}</span><b>${ok ? "✓ " + yes : "✗ " + no}</b>${mine ? `<span class="mt">la tua</span>` : ""}</div><p>${rich(q.x[k])}</p></div>`;
  }).join("") + `</div>`;
}
export function solHTML(q: Quiz, a: OptionKey | null | undefined): string {
  return (q.e ? `<div class="expl"><h4>In breve</h4><p>${rich(q.e)}</p></div>` : "") + whyHTML(q, a) +
    (q.c ? `<div class="expl"><h4>Commento della raccolta</h4><p>${rich(q.c)}</p></div>` : "") +
    (q.sc && hasVisual(q.sc.id) ? `<button type="button" class="deeper" data-sc="${q.n}">Spiegazione avanzata · ${esc(visualTitle(q.sc.id))}, passo ${q.sc.step + 1} →<small>Animazione passo per passo, con il punto della domanda evidenziato</small></button>` : "") +
    (q.mp && MPT[q.mp] ? `<button type="button" class="deeper" data-mp="${q.mp}">Approfondisci nella Mappa · ${esc(MPT[q.mp])} →<small>La scheda dell'argomento, con widget e vero/falso</small></button>` : "") +
    (q.v ? `<div class="expl"><h4>Attenzione</h4><p>La raccolta non conferma questa risposta: controllala sulle slide prima di impararla.</p></div>` : "");
}
export function record(q: Quiz, a: OptionKey | null | undefined): void {
  if (!a) return;
  recordOne(q.n, a === q.a);
}
export function answer(k: OptionKey): void {
  const R = run();
  const q = R.list[R.i];
  if (R.opt.sim) { R.ans[q.n] = k; renderQ(); return; }
  if (R.ans[q.n] !== undefined) return;
  R.ans[q.n] = k; record(q, k); save(); renderQ();
}
export function next(): void { const R = run(); if (R.i < R.list.length - 1) { R.i++; renderQ(); } else finish(); }
export function prev(): void { const R = run(); if (R.i > 0) { R.i--; renderQ(); } }
/** Jump from the question grid: any question in a simulation, otherwise only those already reached. */
export function goTo(i: number): void {
  const R = run();
  if (i < 0 || i >= R.list.length || (!R.opt.sim && i > (R.top || 0))) return;
  R.i = i; renderQ();
}
export const canGoOn = (): boolean => { const R = run(); return !$("next").hidden && R.i < R.list.length - 1; };
export const leave = (): void => { clearInterval(timerId); run().over = true; $("quitConfirm").hidden = true; show("home"); renderHome(); };
export function finish(stopped?: boolean): void {
  const R = run();
  clearInterval(timerId); R.over = true;
  if (R.opt.sim) R.list.forEach(q => record(q, R.ans[q.n]));
  // B05: a quiz left halfway counts only the questions reached
  const list = stopped && !R.opt.sim ? R.list.filter((q, i) => i <= (R.top || 0) || R.ans[q.n]) : R.list;
  const cut = list.length < R.list.length ? `Interrotto dopo ${list.length} ${list.length === 1 ? "domanda" : "domande"} su ${R.list.length}. ` : "";
  const g = list.filter(q => R.ans[q.n] === q.a).length;
  const w = list.filter(q => R.ans[q.n] && R.ans[q.n] !== q.a).length;
  const ex = R.opt.exam ?? null, sr = subjectRules();
  const { blank: b, pts } = ex || sr ? scoreWith((ex || sr)!, list.length, g, w) : score(list.length, g, w);
  const mins = Math.round((Date.now() - R.t0) / 60000);
  addRun({ at: Date.now(), label: R.opt.label, sim: R.opt.sim || 0, n: list.length, g, w, b, pts: Math.round(pts * 100) / 100, min: mins });
  $("rtitle").textContent = R.opt.label;
  const proj = projectToExam(pts, list.length);
  const projEx = sr ? pts / list.length * sr.questions : 0;
  $("rsub").textContent = ex ? examResult(ex, list, R.ans) : R.opt.sim
    ? `Sull'esame vero (33 domande) questo ritmo vale circa ${fmt(Math.round(proj * 10) / 10)} punti. Il piano chiede almeno 28 in SIM2 e SIM3.`
    : sr ? `${cut}Riportato su ${sr.questions} domande: circa ${fmt(Math.round(projEx * 10) / 10)} punti su ${fmt(sr.questions * sr.right)}. ${mins ? `Tempo: ${mins}′ (${fmt(Math.round(mins * 60 / list.length))}″ a domanda; all'esame circa ${fmt(Math.round(sr.minutes * 60 / sr.questions))}″).` : ""}`
    : `${cut}Riportato su 33 domande: circa ${fmt(Math.round(proj * 10) / 10)} punti. ${mins ? `Tempo: ${mins}′ (${fmt(Math.round(mins * 60 / list.length))}″ a domanda; all'esame circa 110″).` : ""}`;
  $("rscore").innerHTML = [["Punti", fmt(pts)], ["Giuste", g], ["Sbagliate", w], ["In bianco", b]].map(([l, v]) => `<div><b>${v}</b><span>${l}</span></div>`).join("");
  $<HTMLButtonElement>("retryWrong").disabled = !w;
  $("toChapter").hidden = !R.opt.back;
  $("retryWrong").onclick = () => start(shuffle(R.list.filter(q => R.ans[q.n] && R.ans[q.n] !== q.a)), { label: "Rifai gli sbagliati" });
  $("rlist").innerHTML = list.map((q, i) => {
    const a = R.ans[q.n], cls = !a ? "" : a === q.a ? "ok" : "ko";
    return `<details class="rv ${cls}"><summary><span class="mono" style="color:var(--muted)">${i + 1}. Es. ${q.n}</span> ${rich(q.q)}
      <div class="ans">${a ? `Tua: <b>${a}</b> · ` : "In bianco · "}Giusta: <b>${q.a}</b> — ${rich(q.o[q.a])}</div></summary>${solHTML(q, a) || '<p class="note">Nessuna spiegazione disponibile.</p>'}</details>`;
  }).join("");
  show("results");
}

/** Results line of a simulation with exam rules: points out of the full exam, pass mark, topics where points were lost. */
function examResult(ex: ExamRules, list: Quiz[], ans: QuizRun["ans"]): string {
  const g = list.filter(q => ans[q.n] === q.a).length, w = list.filter(q => ans[q.n] && ans[q.n] !== q.a).length;
  const { pts, passed } = scoreWith(ex, list.length, g, w);
  const lost: Record<string, number> = {};
  list.forEach(q => { const a = ans[q.n], got = !a ? ex.blank : a === q.a ? ex.right : ex.wrong; if (got < ex.right) lost[q.t] = (lost[q.t] || 0) + ex.right - got; });
  const topics = Object.entries(lost).sort((a, b) => b[1] - a[1]).map(([t, p]) => `${TOPICS[t] ? TOPICS[t][1] : t} −${fmt(p)}`);
  return (passed === null ? "" : passed ? "Superato. " : "Non superato. ") +
    `${fmt(pts)} punti su ${fmt(ex.questions * ex.right)}${ex.pass === null ? "" : ` (serve più di ${fmt(ex.pass)})`}. ` +
    (list.length < ex.questions ? `Simulazione su ${list.length} ${list.length === 1 ? "domanda" : "domande"} invece di ${ex.questions}. ` : "") +
    (topics.length ? `Punti persi per argomento: ${topics.join(" · ")}.` : "Nessun punto perso.");
}

/** Wiring done once at start-up, in the original order (called by main-claude.ts). */
export function initQuiz() {
  initReport();
  $("skip").onclick = () => {
    const R = run(), q = R.list[R.i];
    if (R.opt.sim) { if (R.ans[q.n]) { delete R.ans[q.n]; renderQ(); } else next(); return; }
    R.ans[q.n] = null; renderQ();
  };
  $("next").onclick = next;
  $("prev").onclick = prev;
  /* swipe on phone: left = next (only if allowed), right = previous */
  (function () {
    let x0: number | null = null, y0 = 0;
    $("quiz").addEventListener("touchstart", e => { if (e.touches.length !== 1) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    $("quiz").addEventListener("touchend", e => {
      if (x0 === null || !R || (e.target as Element).closest("#qrep")) { x0 = null; return; } // no swipe while writing a report
      const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      if (dx < 0) { if (canGoOn()) next(); } else prev();
    }, { passive: true });
  })();
  $("quit").onclick = () => {
    const R = run(), answered = Object.keys(R.ans).length;
    if (R.opt.sim && answered) { $("quitConfirm").hidden = false; return; } // B02: never drop a simulation silently
    clearInterval(timerId); if (answered) finish(true); else leave();
  };
  $("quitNo").onclick = () => { $("quitConfirm").hidden = true; };
  $("quitSubmit").onclick = () => { $("quitConfirm").hidden = true; finish(); };
  $("quitDrop").onclick = leave;
  document.addEventListener("keydown", e => {
    if ($("quiz").hidden || !$("scena").hidden || !$("figura").hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$("qrep").hidden) { if (e.key === "Escape") { repClose(); $("rpOpen").focus(); } return; } // typing a note: no shortcuts
    const k = e.key.toUpperCase();
    const R = run(), q = R.list[R.i];
    if ("ABCDE".includes(k) && k.length === 1 && isOpt(q, k) && q.o[k]) answer(k);
    else if ("12345".includes(k) && k.length === 1) { const key = "ABCDE"[+k - 1]; if (isOpt(q, key) && q.o[key]) answer(key); }
    else if (e.key === "Enter" && !$("next").hidden && !(document.activeElement && document.activeElement.tagName === "BUTTON")) next();
    else if (e.key === "ArrowRight" && canGoOn()) next();
    else if (e.key === "ArrowLeft") prev();
    else if (k === "T" && e.key.length === 1) toggleTheory();
    else if (e.key === "Escape") toggleTheory(false);
  });

  $("home2").onclick = () => { show("home"); renderHome(); };
  $("toChapter").onclick = () => { const b = R?.opt.back; if (b) coBackToTry(b.co, b.sec); };

}
