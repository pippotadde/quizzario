import type { Block, Chapter, Checkpoint, CourseItem, Deck, LayerId, Quiz } from "../../shared/content-types";
import type { Session } from "../../shared/state";
import { shuffle } from "../core/random";
import { CO_PARTS, COURSE, CO_BY, TL, quizTheory } from "./data";
import { S, pool, hist, isWrongNow, markSeen, sessions } from "./store";
import { $, esc, fmt, rich, toast } from "./dom";
import { renderHome, LEVELS } from "./home";
import { MPT } from "./mappa";
import { show } from "./nav";
import { SUBJECT } from "./subject";
import { R, start } from "./quiz";
import { hasVisual, openVisual, visualDock, visualKind, visualTitle } from "./visual";
import { exOfChapter, openEsercizi } from "./esercizi";

export let coCur: string | null = null; // null = index, otherwise chapter id
export const coMd = (s: string): string => rich(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
export const coRead = (id: string): boolean => !!S.cs[id];
export const coQuizzes = (ch: Chapter): Quiz[] => pool(q => (ch.maps || []).includes(q.mp) || !!(q.sc && (ch.scenes || []).includes(q.sc.id)));
export const coLast = (c: CourseItem): Session | undefined => sessions().filter(s => s.label === c.t).slice(-1)[0];
/** Never seen or wrong last time first, then the rest; each group shuffled. */
export function coOrder(qs: Quiz[]): Quiz[] {
  const fresh = shuffle(qs.filter(q => !hist(q.n) || isWrongNow(q.n))), rest = shuffle(qs.filter(q => hist(q.n) && !isWrongNow(q.n)));
  return fresh.concat(rest);
}
/** Layer of a chapter: the most common layer among its quizzes (colour of its bar and label). */
export function coLayer(ch: Chapter): LayerId {
  const n: Partial<Record<LayerId, number>> = {};
  for (const q of coQuizzes(ch)) n[TL[q.t]] = (n[TL[q.t]] || 0) + 1;
  let best: LayerId = "gen";
  for (const [l] of LEVELS) if ((n[l] || 0) > (n[best] || 0)) best = l;
  return best;
}
/** Reading time of a chapter in minutes (about 200 words a minute). */
export function coMinutes(ch: Chapter): number {
  const words = JSON.stringify(ch.body).split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}
/** True while the chapter was opened from a quiz's theory: «Indietro» goes back to that quiz. */
let coFromQuiz = false;
/** Opens the index (null) or a chapter, optionally scrolled to section `sec` (index of its heading block). */
export function openCorso(id: string | null, sec: number | null = null, fromQuiz = false): void {
  visualDock(); // a scene borrowed by the old chapter goes home before the body is replaced
  coCur = id && CO_BY[id] && (CO_BY[id] as Chapter).body ? id : null;
  coFromQuiz = fromQuiz && !!coCur;
  $("coBack").textContent = coFromQuiz ? "← Torna al quiz" : "← Indietro";
  show("corso");
  if (coCur) renderChapter(CO_BY[coCur] as Chapter); else renderCourseIndex();
  if (coCur && sec !== null) secGo(sec, "auto");
}
export function renderCourseIndex(): void {
  $("coBar").textContent = "Corso";
  secSetup([]);
  let h = `<h1>Corso</h1><p class="sub">${SUBJECT.id === "reti" ? "Il programma di Reti di calcolatori 2026/27, dal livello fisico alle applicazioni. Ogni capitolo unisce la teoria, le scene e le schede della Mappa." : `Il programma di ${SUBJECT.name}. Ogni capitolo unisce la teoria e i quiz dell'argomento.`} I checkpoint usano solo i quiz degli argomenti già visti.</p>`;
  for (const part of [1, 2]) {
    if (!CO_PARTS[part]) continue; // a subject may have a single part
    h += `<div class="co-part">${rich(CO_PARTS[part])}</div><div class="co-list">`;
    for (const c of COURSE.filter(x => x.part === part)) {
      if ("ck" in c) {
        const last = coLast(c);
        h += `<button type="button" class="co-item ck" data-ck="${c.id}"><span class="n">✓</span><b>${rich(c.t)}</b><small>${c.k} quiz ${c.exam ? `in ${ckMinutes()}′, come all'esame` : "sugli argomenti visti fin qui"}</small><span class="st">${last ? fmt(last.pts) + " / " + last.n : ""}</span></button>`;
      } else {
        const st = !c.body ? "in preparazione" : coRead(c.id) ? "✓ letto" : "";
        h += `<button type="button" class="co-item" data-co="${c.id}" ${c.body ? "" : "disabled"}><span class="n">${String(c.n).padStart(2, "0")}</span><b>${rich(c.t)}</b><small>${rich(c.sum)}</small><span class="st ${coRead(c.id) ? "ok" : ""}">${st}</span></button>`;
      }
    }
    h += `</div>`;
  }
  $("coBody").innerHTML = h;
  $("coBody").querySelectorAll<HTMLElement>("[data-co]").forEach(b => b.onclick = () => openCorso(b.dataset.co!));
  $("coBody").querySelectorAll<HTMLElement>("[data-ck]").forEach(b => b.onclick = () => coCheckpoint(CO_BY[b.dataset.ck!] as Checkpoint));
}
/** Minutes of an exam-like checkpoint: Reti keeps its 60′, the other subjects take them from their exam rules. */
const ckMinutes = (): number => SUBJECT.id === "reti" ? 60 : SUBJECT.exam.minutes;
export function coCheckpoint(c: Checkpoint): void {
  const qs = coOrder(pool(q => c.topics.includes(q.t))).slice(0, c.k);
  if (!qs.length) { toast("Nessun quiz disponibile con le impostazioni attuali"); return; }
  start(c.exam ? shuffle(qs) : qs, c.exam ? { label: c.t, sim: "corso", seconds: ckMinutes() * 60 } : { label: c.t });
}
export function coBlock(b: Block, k: number): string {
  switch (b[0]) {
    case "h": return `<h3 id="co-s${k}">${rich(b[1])}</h3>`;
    case "p": return `<p>${coMd(b[1])}</p>`;
    case "def": return `<div class="co-def"><b>${rich(b[1])}</b> · ${coMd(b[2])}</div>`;
    case "ul": return `<ul>${b[1].map(x => `<li>${coMd(x)}</li>`).join("")}</ul>`;
    case "trap": case "tip": case "warn": {
      const md = b[1], inner = Array.isArray(md) ? `<ul>${md.map(x => `<li>${coMd(x)}</li>`).join("")}</ul>` : coMd(md);
      return `<div class="co-box ${b[0]}"><span class="lab">${BOX_LABEL[b[0]]}</span>${inner}</div>`;
    }
    case "f": return `<div class="co-f">${rich(b[1])}${b[2] ? `<small>${coMd(b[2])}</small>` : ""}</div>`;
    case "tbl": return `<div class="co-tbl"><table><thead><tr>${b[1].map(x => `<th>${rich(x)}</th>`).join("")}</tr></thead><tbody>${b[2].map(r => `<tr>${r.map(x => `<td>${coMd(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    case "scene": {
      if (!hasVisual(b[1])) return "";
      return `<div class="c-scene" data-k="${k}"><button type="button" class="deeper c-scbtn">▶ ${visualKind(b[1])} · ${esc(visualTitle(b[1]))}, passo ${b[2] + 1}<small>${esc(b[4] || "")}</small></button><div class="c-schost"></div></div>`;
    }
  }
  return "";
}
/* ---------- "Prova subito" (6.6e): up to 3 quizzes at the end of each section that has its own ---------- */
const TRY_N = 3;
/** Quizzes (in the current pool) whose theory is a section of this chapter, by heading index. */
export function coTries(ch: Chapter): Map<number, Quiz[]> {
  const m = new Map<number, Quiz[]>();
  for (const q of pool()) {
    const t = quizTheory(q);
    if (t && t.ch === ch && t.k !== null) m.set(t.k, [...(m.get(t.k) || []), q]);
  }
  return m;
}
function tryBox(ch: Chapter, k: number, qs: Quiz[]): string {
  const n = Math.min(TRY_N, qs.length), t = String(ch.body[k][1]);
  return `<div class="co-try"><span><b>Prova subito</b><small>${n} quiz su ${rich(t)}</small></span>` +
    `<button type="button" class="btn primary" data-try="${k}">${n === 1 ? "Inizia il quiz" : `Inizia i ${n} quiz`}</button></div>`;
}
/** Back from "Prova subito": the chapter, scrolled so that the section's box is under the bar. */
export function coBackToTry(id: string, k: number): void {
  openCorso(id);
  const box = document.querySelector(`#coBody [data-try="${k}"]`)?.closest(".co-try");
  if (box) window.scrollTo({ top: box.getBoundingClientRect().top + scrollY - secTop() - 8, behavior: "auto" });
}
/** The chapter body, with a "Prova subito" box closing every section that has quizzes. */
function bodyWithTries(ch: Chapter, tries: Map<number, Quiz[]>): string {
  let out = "", sec = -1;
  const close = () => { const qs = sec >= 0 ? tries.get(sec) : undefined; if (qs?.length) out += tryBox(ch, sec, qs); };
  ch.body.forEach((b, k) => { if (b[0] === "h") { close(); sec = k; } out += coBlock(b, k); });
  close();
  return out;
}
/** Box at the end of a chapter with class exercises (Fisica 2): opens the list at their deck. */
function exBox(ch: Chapter): string {
  const ex = SUBJECT.hasExercises ? exOfChapter(ch.id) : [];
  if (!ex.length) return "";
  return `<div class="co-try ex-try"><span><b>Esercizi d'aula di questo capitolo&nbsp;· ${ex.length}</b><small>Problemi svolti in aula: all'esame ne esce uno da risolvere.</small></span>` +
    `<button type="button" class="btn primary" data-exdeck="${ex[0].deck}">Apri gli esercizi</button></div>`;
}
const BOX_LABEL = { trap: "Trappola da quiz", tip: "Da ricordare", warn: "Da verificare sulle slide" };
export function renderChapter(ch: Chapter): void {
  const i = COURSE.indexOf(ch), prev = COURSE[i - 1], next = COURSE[i + 1], qn = coQuizzes(ch).length;
  $("coBar").textContent = `Capitolo ${ch.n}`;
  const secs = ch.body.map((b, k) => [b, k] as const).filter(([b]) => b[0] === "h");
  const tries = coTries(ch);
  const layer = coLayer(ch), layerName = (LEVELS.find(([l]) => l === layer) || LEVELS[0])[1];
  const pn = (c: CourseItem | undefined, cls: string, lab: string) => !c ? "<span></span>" : `<button type="button" class="${cls}" data-go="${c.id}" ${"ck" in c || c.body ? "" : "disabled"}><small>${lab}</small>${rich("ck" in c ? c.t : c.n + ". " + c.t)}${"ck" in c || c.body ? "" : " · in preparazione"}</button>`;
  $("coBody").innerHTML = `<article class="co-ch" data-layer="${layer}" style="--lc:var(--${layer})"><div class="co-eb">${layerName} · Capitolo ${ch.n} · ${rich(CO_PARTS[ch.part].split(" · ")[0])}</div><h1>${rich(ch.t)}</h1><p class="sub">${rich(ch.sum)}</p>` +
    `<p class="co-src">${secs.length} ${secs.length === 1 ? "sezione" : "sezioni"} · circa ${coMinutes(ch)} minuti di lettura${ch.src ? ` · Fonte · ${esc(ch.src)}` : ""}</p>` +
    bodyWithTries(ch, tries) + exBox(ch) +
    `<div class="co-end"><h3>Per esercitarti</h3>` +
    (ch.maps && ch.maps.length ? `<div class="co-chips">${ch.maps.filter(m => MPT[m]).map(m => `<button type="button" data-mp="${m}">Mappa · ${esc(MPT[m])}</button>`).join("")}</div>` : "") +
    `<button type="button" class="btn primary" id="coQuiz" ${qn ? "" : "disabled"}>Fai i quiz del capitolo (${qn})</button>` +
    `<button type="button" class="btn" id="coDone" ${coRead(ch.id) ? "disabled" : ""}>${coRead(ch.id) ? "✓ Capitolo letto" : "Segna come letto"}</button></div>` +
    `<div class="co-pn">${pn(prev, "pv", "← precedente")}${next ? pn(next, "nx", "successivo →") : ""}</div></article>`;
  const B = $("coBody");
  secSetup(secs.map(([b, k]) => ({ k, t: b[1] as string })), layer);
  B.querySelectorAll<HTMLElement>(".c-scene").forEach(w => w.querySelector<HTMLElement>(".c-scbtn")!.onclick = () => {
    const b = ch.body[+w.dataset.k!];
    if (b[0] !== "scene") return;
    const [, id, step, opt] = b;
    visualDock(); w.classList.add("on");
    openVisual(id, step, { opt: opt || undefined, step: -1, hl: [], note: "" }, w.querySelector<HTMLElement>(".c-schost"));
  });
  B.querySelectorAll<HTMLElement>("[data-try]").forEach(b => b.onclick = () => {
    const k = +b.dataset.try!, qs = tries.get(k);
    if (qs?.length) start(coOrder(qs).slice(0, TRY_N), { label: `Prova subito · ${String(ch.body[k][1])}`, back: { co: ch.id, sec: k } });
  });
  B.querySelector<HTMLElement>("[data-exdeck]")?.addEventListener("click", ev => openEsercizi(null, { filter: "all", deck: (ev.currentTarget as HTMLElement).dataset.exdeck as Deck }));
  $("coQuiz").onclick = () => { const qs = coOrder(coQuizzes(ch)); if (qs.length) start(qs.slice(0, Math.max(S.prefs.count, Math.min(qs.length, 20))), { label: `Corso · capitolo ${ch.n}` }); };
  $("coDone").onclick = () => { coMark(ch); renderChapter(ch); };
  B.querySelectorAll<HTMLElement>(".co-pn [data-go]").forEach(b => b.onclick = () => {
    const c = CO_BY[b.dataset.go!];
    if (b.classList.contains("nx")) coMark(ch);
    if ("ck" in c) coCheckpoint(c); else openCorso(c.id);
  });
}
export function coMark(ch: Chapter): void { markSeen("cs", ch.id); }

/* ---------- sections: progress bar, "Sezione k di n", index (phone menu, PC sidebar) ---------- */
type Sec = { k: number; t: string };
let SECS: Sec[] = [], secCur = -1, secRaf = 0;
const smooth = (): ScrollBehavior => matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
/** Bottom edge of the sticky bar, and the line under it where a section counts as reached. */
const secTop = (): number => $("corso").querySelector<HTMLElement>(".co-top")!.getBoundingClientRect().height;
const SEC_LINE = (): number => Math.max(secTop() + 24, 140);
function secGo(k: number, behavior: ScrollBehavior = smooth()): void {
  const el = document.getElementById("co-s" + k);
  secMenu(false);
  if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - secTop() - 8, behavior });
}
function secMenu(open: boolean): void {
  $("coSecList").hidden = !open;
  $("coSecBtn").setAttribute("aria-expanded", String(open));
}
function secList(): string {
  return SECS.map((s, i) => `<button type="button" data-sec="${s.k}"${i === secCur ? ' aria-current="true"' : ""}><span class="mk">${i < secCur ? "✓" : i + 1}</span>${rich(s.t)}</button>`).join("");
}
/** Fills the index and the bar for a chapter (an empty list hides them: course index). */
function secSetup(secs: Sec[], layer?: LayerId): void {
  SECS = secs; secCur = -2;
  $("coProg").hidden = !secs.length;
  $("coProg").style.setProperty("--lc", layer ? `var(--${layer})` : "var(--accent)");
  $("coToc").style.setProperty("--lc", layer ? `var(--${layer})` : "var(--accent)");
  secMenu(false);
  secUpdate();
}
/** Current section = the last heading above the sticky header; progress = how far the chapter is read. */
export function secUpdate(): void {
  const art = document.querySelector<HTMLElement>("#coBody .co-ch");
  if (!SECS.length || !art || $("corso").hidden) {
    $("coToc").hidden = true; $("coToc").innerHTML = "";
    return;
  }
  const top = SEC_LINE();
  let cur = -1;
  SECS.forEach((s, i) => { const el = document.getElementById("co-s" + s.k); if (el && el.getBoundingClientRect().top <= top) cur = i; });
  const r = art.getBoundingClientRect(), span = r.height - (innerHeight - top);
  const p = span > 0 ? Math.min(1, Math.max(0, (top - r.top) / span)) : 1;
  $("coFill").style.width = (p * 100).toFixed(1) + "%";
  if (cur === secCur && !$("coToc").hidden) return;
  secCur = cur;
  $("coSecTxt").innerHTML = cur < 0 ? `<b>Inizio</b> · ${SECS.length} sezioni` : `<b>Sezione ${cur + 1} di ${SECS.length}</b> · ${rich(SECS[cur].t)}`;
  const head = (document.querySelector("#coBody .co-eb")?.textContent?.split(" · ")[1] || "") + " · " + (art.querySelector("h1")?.textContent || "");
  $("coSecList").innerHTML = secList();
  $("coToc").innerHTML = `<div class="tt">${esc(head)}</div>` + secList();
  $("coToc").hidden = false;
}

/** Wiring of the section bar (once). */
function initSections(): void {
  $("coSecBtn").onclick = () => secMenu($("coSecList").hidden === true);
  for (const id of ["coSecList", "coToc"]) $(id).addEventListener("click", e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-sec]");
    if (b) secGo(+b.dataset.sec!);
  });
  addEventListener("scroll", () => { if (!secRaf) secRaf = requestAnimationFrame(() => { secRaf = 0; secUpdate(); }); }, { passive: true });
  addEventListener("resize", () => secUpdate());
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("coSecList").hidden) secMenu(false); });
}

/** Wiring done once at start-up, in the original order (called by main-claude.ts). */
export function initCorso() {
  $("coOpen").onclick = () => openCorso(null);
  initSections();
  $("coBack").onclick = () => {
    if (coFromQuiz && R && !R.over) { coFromQuiz = false; show("quiz"); return; }
    if (coCur) openCorso(null); else { show("home"); renderHome(); }
  };

}
