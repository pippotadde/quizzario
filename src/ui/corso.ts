import type { Block, Chapter, Checkpoint, CourseItem, Quiz } from "../../shared/content-types";
import type { Session } from "../../shared/state";
import { SCENES } from "./scenes/index";
import { shuffle } from "../core/random";
import { CO_PARTS, COURSE, CO_BY } from "./data";
import { S, save, pool, hist, isWrongNow } from "./store";
import { $, esc, fmt, toast } from "./dom";
import { renderHome } from "./home";
import { MPT } from "./mappa";
import { show } from "./nav";
import { start } from "./quiz";
import { openScene, scDock } from "./scenes/engine";

export let coCur: string | null = null; // null = index, otherwise chapter id
export const coMd = (s: string): string => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
export const coRead = (id: string): boolean => !!(S.cs && S.cs[id]);
export const coQuizzes = (ch: Chapter): Quiz[] => pool(q => (ch.maps || []).includes(q.mp) || !!(q.sc && (ch.scenes || []).includes(q.sc.id)));
export const coLast = (c: CourseItem): Session | undefined => (S.sessions || []).filter(s => s.label === c.t).slice(-1)[0];
/** Never seen or wrong last time first, then the rest; each group shuffled. */
export function coOrder(qs: Quiz[]): Quiz[] {
  const fresh = shuffle(qs.filter(q => !hist(q.n) || isWrongNow(q.n))), rest = shuffle(qs.filter(q => hist(q.n) && !isWrongNow(q.n)));
  return fresh.concat(rest);
}
export function openCorso(id: string | null): void {
  scDock(); // a scene borrowed by the old chapter goes home before the body is replaced
  coCur = id && CO_BY[id] && (CO_BY[id] as Chapter).body ? id : null;
  show("corso");
  if (coCur) renderChapter(CO_BY[coCur] as Chapter); else renderCourseIndex();
}
export function renderCourseIndex(): void {
  $("coBar").textContent = "Corso";
  let h = `<h1>Corso</h1><p class="sub">Il programma di Reti di calcolatori 2026/27, dal livello fisico alle applicazioni. Ogni capitolo unisce la teoria, le scene e le schede della Mappa. I checkpoint usano solo i quiz degli argomenti già visti.</p>`;
  for (const part of [1, 2]) {
    h += `<div class="co-part">${esc(CO_PARTS[part])}</div><div class="co-list">`;
    for (const c of COURSE.filter(x => x.part === part)) {
      if ("ck" in c) {
        const last = coLast(c);
        h += `<button type="button" class="co-item ck" data-ck="${c.id}"><span class="n">✓</span><b>${esc(c.t)}</b><small>${c.k} quiz ${c.exam ? "in 60′, come all'esame" : "sugli argomenti visti fin qui"}</small><span class="st">${last ? fmt(last.pts) + " / " + last.n : ""}</span></button>`;
      } else {
        const st = !c.body ? "in preparazione" : coRead(c.id) ? "✓ letto" : "";
        h += `<button type="button" class="co-item" data-co="${c.id}" ${c.body ? "" : "disabled"}><span class="n">${c.n}</span><b>${esc(c.t)}</b><small>${esc(c.sum)}</small><span class="st ${coRead(c.id) ? "ok" : ""}">${st}</span></button>`;
      }
    }
    h += `</div>`;
  }
  $("coBody").innerHTML = h;
  $("coBody").querySelectorAll<HTMLElement>("[data-co]").forEach(b => b.onclick = () => openCorso(b.dataset.co!));
  $("coBody").querySelectorAll<HTMLElement>("[data-ck]").forEach(b => b.onclick = () => coCheckpoint(CO_BY[b.dataset.ck!] as Checkpoint));
}
export function coCheckpoint(c: Checkpoint): void {
  const qs = coOrder(pool(q => c.topics.includes(q.t))).slice(0, c.k);
  if (!qs.length) { toast("Nessun quiz disponibile con le impostazioni attuali"); return; }
  start(c.exam ? shuffle(qs) : qs, c.exam ? { label: c.t, sim: "corso", seconds: 60 * 60 } : { label: c.t });
}
export function coBlock(b: Block, k: number): string {
  switch (b[0]) {
    case "h": return `<h3 id="co-s${k}">${esc(b[1])}</h3>`;
    case "p": return `<p>${coMd(b[1])}</p>`;
    case "def": return `<div class="co-def"><b>${esc(b[1])}</b> · ${coMd(b[2])}</div>`;
    case "ul": return `<ul>${b[1].map(x => `<li>${coMd(x)}</li>`).join("")}</ul>`;
    case "trap": case "tip": case "warn":
      return `<div class="co-box ${b[0]}"><span class="lab">${BOX_LABEL[b[0]]}</span>${coMd(b[1])}</div>`;
    case "f": return `<div class="co-f">${esc(b[1])}${b[2] ? `<small>${coMd(b[2])}</small>` : ""}</div>`;
    case "tbl": return `<div class="co-tbl"><table><thead><tr>${b[1].map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${b[2].map(r => `<tr>${r.map(x => `<td>${coMd(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    case "scene": {
      const sc = SCENES[b[1]]; if (!sc) return "";
      return `<div class="c-scene" data-k="${k}"><button type="button" class="deeper c-scbtn">▶ Scena · ${esc(sc.title)}, passo ${b[2] + 1}<small>${esc(b[4] || "")}</small></button><div class="c-schost"></div></div>`;
    }
  }
  return "";
}
const BOX_LABEL = { trap: "Trappola da quiz", tip: "Da ricordare", warn: "Da verificare sulle slide" };
export function renderChapter(ch: Chapter): void {
  const i = COURSE.indexOf(ch), prev = COURSE[i - 1], next = COURSE[i + 1], qn = coQuizzes(ch).length;
  $("coBar").textContent = `Capitolo ${ch.n}`;
  const secs = ch.body.map((b, k) => [b, k] as const).filter(([b]) => b[0] === "h");
  const pn = (c: CourseItem | undefined, cls: string, lab: string) => !c ? "<span></span>" : `<button type="button" class="${cls}" data-go="${c.id}" ${"ck" in c || c.body ? "" : "disabled"}><small>${lab}</small>${esc("ck" in c ? c.t : c.n + ". " + c.t)}${"ck" in c || c.body ? "" : " · in preparazione"}</button>`;
  $("coBody").innerHTML = `<article class="co-ch"><div class="co-eb">Capitolo ${ch.n} · ${esc(CO_PARTS[ch.part].split(" · ")[0])}</div><h1>${esc(ch.t)}</h1><p class="sub">${esc(ch.sum)}</p>` +
    (ch.src ? `<p class="co-src">Fonte · ${esc(ch.src)}</p>` : "") +
    `<nav class="co-toc" aria-label="Sezioni">${secs.map(([b, k]) => `<button type="button" data-sec="${k}">${esc(b[1])}</button>`).join("")}</nav>` +
    ch.body.map(coBlock).join("") +
    `<div class="co-end"><h3>Per esercitarti</h3>` +
    (ch.maps && ch.maps.length ? `<div class="co-chips">${ch.maps.filter(m => MPT[m]).map(m => `<button type="button" data-mp="${m}">Mappa · ${esc(MPT[m])}</button>`).join("")}</div>` : "") +
    `<button type="button" class="btn primary" id="coQuiz" ${qn ? "" : "disabled"}>Fai i quiz del capitolo (${qn})</button>` +
    `<button type="button" class="btn" id="coDone" ${coRead(ch.id) ? "disabled" : ""}>${coRead(ch.id) ? "✓ Capitolo letto" : "Segna come letto"}</button></div>` +
    `<div class="co-pn">${pn(prev, "pv", "← precedente")}${next ? pn(next, "nx", "successivo →") : ""}</div></article>`;
  const B = $("coBody");
  B.querySelectorAll<HTMLElement>("[data-sec]").forEach(b => b.onclick = () => { const el = $("co-s" + b.dataset.sec); if (el) el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); });
  B.querySelectorAll<HTMLElement>(".c-scene").forEach(w => w.querySelector<HTMLElement>(".c-scbtn")!.onclick = () => {
    const b = ch.body[+w.dataset.k!];
    if (b[0] !== "scene") return;
    const [, id, step, opt] = b;
    scDock(); w.classList.add("on");
    openScene(id, step, { opt: opt || undefined, step: -1, hl: [], note: "" }, w.querySelector<HTMLElement>(".c-schost"));
  });
  $("coQuiz").onclick = () => { const qs = coOrder(coQuizzes(ch)); if (qs.length) start(qs.slice(0, Math.max(S.count, Math.min(qs.length, 20))), { label: `Corso · capitolo ${ch.n}` }); };
  $("coDone").onclick = () => { coMark(ch); renderChapter(ch); };
  B.querySelectorAll<HTMLElement>(".co-pn [data-go]").forEach(b => b.onclick = () => {
    const c = CO_BY[b.dataset.go!];
    if (b.classList.contains("nx")) coMark(ch);
    if ("ck" in c) coCheckpoint(c); else openCorso(c.id);
  });
}
export function coMark(ch: Chapter): void { S.cs = S.cs || {}; if (!S.cs[ch.id]) { S.cs[ch.id] = Date.now(); save(); } }

/** Wiring done once at start-up, in the original order (called by main-claude.ts). */
export function initCorso() {
  $("coOpen").onclick = () => openCorso(null);
  $("coBack").onclick = () => { if (coCur) openCorso(null); else { show("home"); renderHome(); } };

}
