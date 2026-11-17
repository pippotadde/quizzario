// Engine of the Fisica 2 figures: one SVG per step, with optional sliders. Opened like the Reti scenes
// (full-screen overlay #figura or docked inside a chapter, ← →, swipe, #scena/<id>, «Indietro»), in its own files.
import { FIGURES } from "./index";
import { shuffle } from "../../core/random";
import { QUIZ, BY } from "../data";
import { pool } from "../store";
import { $, esc, fmt, rich, toast } from "../dom";
import { navSync } from "../nav";
import { start } from "../quiz";
import type { Quiz, SceneOpt } from "../../../shared/content-types";
import type { SceneFocus } from "../scenes/types";
import type { FigState, FigVals, ResolvedFigure } from "./types";

export let FG: FigState | null = null;
/** The open figure; only called while the figure console is in use. */
function cur(): FigState {
  if (!FG) throw new Error("no figure open");
  return FG;
}
const figMd = (s: string): string => rich(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
export function figResolve(id: string, opt?: SceneOpt | null): ResolvedFigure {
  const base = FIGURES[id];
  if (!("build" in base)) return base;
  const o = Object.assign({}, base.def, opt || {});
  return { id, title: base.title, sub: base.sub, tag: base.tag, vars: base.vars, opt: o, steps: base.build(o) };
}
/** Slider defaults of every step (the first step that names a key sets it). */
function figDefaults(fg: ResolvedFigure): FigVals {
  const v: FigVals = {};
  for (const st of fg.steps) for (const [k, , , , , d] of st.ctl || []) if (!(k in v)) v[k] = d;
  return v;
}
export function figQuizFor(id: string, opt: SceneOpt, i: number): Quiz[] {
  return QUIZ.filter(q => !q.dup && q.sc && q.sc.id === id && q.sc.step === i && (!q.sc.opt || Object.entries(q.sc.opt).every(([k, v]) => opt[k] === v)));
}
function figBuildAll(): void {
  const fg = cur().fg;
  $("figTitle").textContent = fg.title; $("figTag").textContent = (fg.tag || "Figura") + " · " + fg.steps.length + " passi";
  $("figVars").hidden = !fg.vars;
  $("figVars").innerHTML = (fg.vars || []).map(([k, lab, opts]) => `<span>${esc(lab)}</span><span class="grp">${opts.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${(fg.opt || {})[k] === v}">${esc(t)}</button>`).join("")}</span>`).join("");
  $("figVars").querySelectorAll<HTMLElement>("button").forEach(b => b.onclick = () => {
    const C = cur(), o = Object.assign({}, C.fg.opt, { [b.dataset.k!]: b.dataset.v! });
    C.fg = figResolve(C.fg.id, o); C.link = null;
    const def = figDefaults(C.fg);
    C.vals = Object.assign(def, Object.fromEntries(Object.entries(C.vals).filter(([k]) => k in def)));
    figBuildAll(); figGo(Math.min(C.i, C.fg.steps.length - 1));
  });
  const o = fg.opt || {};
  $("figSteps").innerHTML = fg.steps.map((st, i) => { const nq = figQuizFor(fg.id, o, i).length;
    return `<li><button type="button" data-i="${i}"><span class="n">${i + 1}</span><span>${esc(st.title)}</span>${nq ? `<span class="q">${nq} quiz</span>` : ""}</button></li>`; }).join("");
  $("figSteps").querySelectorAll<HTMLElement>("button").forEach(b => b.onclick = () => { figGo(+b.dataset.i!); $("figura").querySelector<HTMLElement>(".scbody")!.scrollTo({ top: 0, behavior: "smooth" }); });
}
/** Redraws the SVG of the current step with the current slider values. */
function figDraw(): void {
  const C = cur();
  $("figSvg").innerHTML = `<svg viewBox="0 0 360 310" class="scsvg figsvg" role="img" aria-label="${esc(C.fg.title)}">${C.fg.steps[C.i].draw(C.vals)}</svg>`;
}
export function openFigure(id: string, step?: number, link?: SceneFocus | null, host?: HTMLElement | null): void {
  if (!FIGURES[id]) return;
  if (host) host.appendChild($("figura").querySelector<HTMLElement>(".figin")!); else figDock();
  const opt = link && link.opt ? link.opt : (FG && FG.fg.id === id ? FG.fg.opt : null);
  const fg = figResolve(id, opt);
  FG = { fg, i: 0, vals: figDefaults(fg), link: link || null };
  figBuildAll();
  if (!host) { $("figura").hidden = false; navSync(); }
  figGo(step || 0);
}
export function figGo(i: number): void {
  const C = cur(), fg = C.fg;
  i = Math.max(0, Math.min(fg.steps.length - 1, i)); C.i = i;
  const st = fg.steps[i], lk = C.link && C.link.step === i ? C.link : null;
  figDraw();
  const ctl = st.ctl || [];
  $("figCtl").hidden = !ctl.length;
  $("figCtl").innerHTML = ctl.map(([k, lab, min, max, step]) => `<label class="fig-sl"><span>${esc(lab)}</span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${C.vals[k]}"><output data-o="${k}">${fmt(C.vals[k])}</output></label>`).join("");
  $("figCtl").querySelectorAll<HTMLInputElement>("input[data-k]").forEach(inp => inp.oninput = () => {
    const k = inp.dataset.k!; cur().vals[k] = +inp.value;
    $("figCtl").querySelector<HTMLElement>(`output[data-o="${k}"]`)!.textContent = fmt(+inp.value);
    figDraw();
  });
  const qs = figQuizFor(fg.id, fg.opt || {}, i);
  $("figCap").innerHTML = `<div class="eb">Passo ${i + 1} di ${fg.steps.length}</div><h3>${esc(st.title)}</h3>` +
    st.text.split("|").map(p => `<p>${figMd(p)}</p>`).join("") +
    (lk ? `<div class="scnote"><b>Il punto della domanda.</b> ${esc(lk.note)}</div>` : "") +
    (qs.length ? `<div class="scqz">Quiz su questo passo: ${qs.map(q => "Es. " + q.n).join(", ")} <button type="button" class="btn" id="figDoQ">Fai questi quiz</button></div>` : "");
  const dq = $("figDoQ"); if (dq) dq.onclick = () => figQuiz(qs, st.title);
  $("figSteps").querySelectorAll<HTMLElement>("button").forEach(b => { const k = +b.dataset.i!; b.classList.toggle("cur", k === i); b.classList.toggle("done", k < i); });
  $("figPos").textContent = `${i + 1}/${fg.steps.length}`;
  $<HTMLButtonElement>("figPrev").disabled = i === 0; $<HTMLButtonElement>("figNext").disabled = i === fg.steps.length - 1;
}
export function figQuiz(qs: Quiz[], title: string): void {
  const ids = new Set(qs.map(q => q.n)), list = pool(q => ids.has(q.n));
  if (!list.length) { toast("Nessun quiz disponibile con le impostazioni attuali"); return; }
  figClose(); start(shuffle(list), { label: "Figura · " + title });
}
export function figClose(): void { $("figura").hidden = true; figDock(); navSync(); }
/* Put the figure console back in its overlay if a course chapter borrowed it. */
export function figDock(): void {
  const box = document.querySelector<HTMLElement>(".figin"), home = $("figura") && $("figura").querySelector<HTMLElement>(".scbody");
  if (!box || !home || box.parentNode === home) return;
  box.closest(".c-scene")?.classList.remove("on");
  home.appendChild(box);
}
export const figInChapter = (): boolean => !$("corso").hidden && !!document.querySelector<HTMLElement>(".c-scene.on .figin");

/** Wiring done once at start-up (called by main-claude.ts). */
export function initFiguresEngine(): void {
  $("figBack").onclick = figClose;
  $("figPrev").onclick = () => figGo(cur().i - 1);
  $("figNext").onclick = () => figGo(cur().i + 1);
  document.addEventListener("keydown", e => {
    const full = !$("figura").hidden;
    if ((!full && !figInChapter()) || !FG || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.target as HTMLElement).closest?.("input, select, textarea")) return; // a slider takes its own arrows
    if (e.key === "ArrowRight") { e.preventDefault(); figGo(FG.i + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); figGo(FG.i - 1); }
    else if (e.key === "Escape" && full) figClose();
  });
  // Swipe left/right on the figure console changes step (not on sliders or parts that scroll sideways).
  const box = document.querySelector<HTMLElement>(".figin")!;
  const sideScroll = (el: HTMLElement | null) => { for (; el && el !== box; el = el.parentElement) if (el.tagName === "INPUT" || (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== "visible")) return true; return false; };
  let x0: number | null = null, y0 = 0;
  box.addEventListener("touchstart", e => { if (e.touches.length !== 1 || sideScroll(e.target as HTMLElement)) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  box.addEventListener("touchend", e => {
    if (x0 === null || !FG) return;
    const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    figGo(FG.i + (dx < 0 ? 1 : -1));
  }, { passive: true });
  // «Spiegazione avanzata» and «Scena» buttons of a quiz linked to a figure (Reti scenes have their own listener).
  document.addEventListener("click", e => { const b = (e.target as Element).closest && (e.target as Element).closest<HTMLElement>("[data-sc]"); if (!b) return; const q = BY[b.dataset.sc!]; if (q && q.sc && FIGURES[q.sc.id]) openFigure(q.sc.id, q.sc.step, q.sc); });
}
