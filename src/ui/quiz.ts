import type { HistEntry } from "../../shared/state";
import { SCENES } from "./scenes/index";
import { shuffle } from "../core/random";
import { score, projectToExam } from "../core/score";
import { TOPICS, BY } from "./data";
import { S, save, hist, isSaved } from "./store";
import { $, esc, fmt } from "./dom";
import { renderHome } from "./home";
import { MPT } from "./mappa";
import { show } from "./nav";

/* ---------- quiz session ---------- */
export let R = null, timerId = null;
export function start(list, opt) {
  if (!list.length) return;
  R = { list, i: 0, ans: {}, opt, t0: Date.now(), deadline: opt.seconds ? Date.now() + opt.seconds * 1000 : 0 };
  $("quitConfirm").hidden = true;
  show("quiz"); renderQ();
  clearInterval(timerId);
  if (R.deadline) timerId = setInterval(tick, 1000);
}
export function tick() {
  const left = Math.max(0, Math.round((R.deadline - Date.now()) / 1000));
  $("qright").innerHTML = `<span class="timer ${left < 300 ? "low" : ""}">⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}</span>`;
  if (!left) { clearInterval(timerId); finish(); }
}
export function renderQ() {
  const q = R.list[R.i], a = R.ans[q.n], sim = !!R.opt.sim, answered = a !== undefined;
  R.top = Math.max(R.top || 0, R.i); // furthest question reached
  $("qpos").textContent = `${R.i + 1} / ${R.list.length}`;
  if (!R.deadline) {
    const g = Object.entries(R.ans).filter(([n, v]) => v === BY[n].a).length, w = Object.entries(R.ans).filter(([n, v]) => v && v !== BY[n].a).length;
    $("qright").textContent = `${fmt(g - w / 3)} pt`;
  } else tick();
  $("qbar").style.width = (R.i / R.list.length * 100) + "%";
  const h = hist(q.n);
  $("qmeta").innerHTML = `<span class="tag">Es. ${q.n}</span><span class="tag acc">${esc(TOPICS[q.t][0])}</span>` +
    (q.ex ? `<span class="tag acc">${q.ex === "esame" ? "Uscita all'esame" : "Esame " + q.ex}</span>` : "") +
    (q.v === 1 ? `<span class="tag warn">risposta da verificare</span>` : q.v === 2 ? `<span class="tag warn">risposta non verificata</span>` : "") +
    (h && !sim ? `<span class="tag">già visto ${h.ok + h.ko}× · ${h.last === "ok" ? "giusto" : "sbagliato"} l'ultima volta</span>` : "") +
    `<button type="button" class="tag star" id="star" aria-pressed="${isSaved(q.n)}">${isSaved(q.n) ? "★ Salvato" : "☆ Salva"}</button>`;
  $("star").onclick = () => {
    S.sv = S.sv || {}; const on = !isSaved(q.n);
    S.sv[q.n] = { on, at: Date.now() }; save();
    $("star").setAttribute("aria-pressed", String(on)); $("star").textContent = on ? "★ Salvato" : "☆ Salva";
  };
  $("qtext").textContent = q.q;
  const reveal = answered && !sim;
  $("qchoices").innerHTML = Object.entries(q.o).map(([k, v]) => {
    let cls = "";
    if (reveal) cls = k === q.a ? "right" : (k === a ? "wrong" : "");
    else if (answered && k === a) cls = "sel";
    return `<button type="button" class="choice ${cls}" data-k="${k}" ${reveal ? "disabled" : ""}><span class="l">${k}</span><span>${esc(v)}</span></button>`;
  }).join("");
  $("qchoices").querySelectorAll<HTMLElement>(".choice").forEach(b => b.onclick = () => answer(b.dataset.k));
  $("qafter").innerHTML = reveal ? verdictHTML(q, a) : "";
  const sol = $("qafter").querySelector<HTMLElement>("[data-sol]");
  if (sol) sol.onclick = () => { $("qafter").querySelector<HTMLElement>(".sols").hidden = false; sol.remove(); };
  $("skip").hidden = answered && !sim;
  $("skip").textContent = sim && answered ? "Togli la risposta" : "Lascia in bianco";
  $("next").hidden = !(answered || sim);
  $("next").textContent = R.i < R.list.length - 1 ? "Successiva →" : sim ? "Consegna" : "Vedi il risultato";
  $<HTMLButtonElement>("prev").disabled = R.i === 0;
}
export function verdictHTML(q, a) {
  const cls = !a ? "skip" : a === q.a ? "ok" : "ko";
  const txt = !a ? `In bianco · la risposta giusta è ${q.a}` : a === q.a ? "Giusto · +1" : `Sbagliato · −⅓ · la risposta giusta è ${q.a}`;
  return `<div class="verdict ${cls}"><span>${txt}</span>${q.e || q.c || q.x ? `<button type="button" class="btn" data-sol>Mostra la spiegazione</button>` : ""}</div>` +
    `<div class="sols" hidden>${solHTML(q, a)}</div>`;
}
export function whyHTML(q, a) {
  if (!q.x) return "";
  const [yes, no] = q.ng || ["Perché sì", "Perché no"];
  const keys = [q.a, ...Object.keys(q.o).filter(k => k !== q.a)];
  return `<div class="expl why"><h4>Opzione per opzione</h4>` + keys.map(k => {
    const ok = k === q.a, mine = k === a;
    return `<div class="wy ${ok ? "yes" : "no"} ${mine ? "mine" : ""}"><div class="wh"><span class="l">${k}</span><b>${ok ? "✓ " + yes : "✗ " + no}</b>${mine ? `<span class="mt">la tua</span>` : ""}</div><p>${esc(q.x[k])}</p></div>`;
  }).join("") + `</div>`;
}
export function solHTML(q, a) {
  return (q.e ? `<div class="expl"><h4>In breve</h4><p>${esc(q.e)}</p></div>` : "") + whyHTML(q, a) +
    (q.c ? `<div class="expl"><h4>Commento della raccolta</h4><p>${esc(q.c)}</p></div>` : "") +
    (q.sc && SCENES[q.sc.id] ? `<button type="button" class="deeper" data-sc="${q.n}">Spiegazione avanzata · ${esc(SCENES[q.sc.id].title)}, passo ${q.sc.step + 1} →<small>Animazione passo per passo, con il punto della domanda evidenziato</small></button>` : "") +
    (q.mp && MPT[q.mp] ? `<button type="button" class="deeper" data-mp="${q.mp}">Approfondisci nella Mappa · ${esc(MPT[q.mp])} →<small>La scheda dell'argomento, con widget e vero/falso</small></button>` : "") +
    (q.v ? `<div class="expl"><h4>Attenzione</h4><p>La raccolta non conferma questa risposta: controllala sulle slide prima di impararla.</p></div>` : "");
}
export function record(q, a) {
  if (!a) return;
  const h = S.h[q.n] = S.h[q.n] || ({ ok: 0, ko: 0 } as HistEntry);
  const res = a === q.a ? "ok" : "ko";
  h[res]++; h.last = res; h.at = Date.now();
}
export function answer(k) {
  const q = R.list[R.i];
  if (R.opt.sim) { R.ans[q.n] = k; renderQ(); return; }
  if (R.ans[q.n] !== undefined) return;
  R.ans[q.n] = k; record(q, k); save(); renderQ();
}
export function next() { if (R.i < R.list.length - 1) { R.i++; renderQ(); } else finish(); }
export function prev() { if (R.i > 0) { R.i--; renderQ(); } }
export const canGoOn = () => !$("next").hidden && R.i < R.list.length - 1;
export const leave = () => { clearInterval(timerId); R.over = true; $("quitConfirm").hidden = true; show("home"); renderHome(); };
export function finish(stopped?) {
  clearInterval(timerId); R.over = true;
  if (R.opt.sim) R.list.forEach(q => record(q, R.ans[q.n]));
  // B05: a quiz left halfway counts only the questions reached
  const list = stopped && !R.opt.sim ? R.list.filter((q, i) => i <= (R.top || 0) || R.ans[q.n]) : R.list;
  const cut = list.length < R.list.length ? `Interrotto dopo ${list.length} ${list.length === 1 ? "domanda" : "domande"} su ${R.list.length}. ` : "";
  const g = list.filter(q => R.ans[q.n] === q.a).length;
  const w = list.filter(q => R.ans[q.n] && R.ans[q.n] !== q.a).length;
  const { blank: b, pts } = score(list.length, g, w);
  const mins = Math.round((Date.now() - R.t0) / 60000);
  S.sessions = (S.sessions || []).concat([{ at: Date.now(), label: R.opt.label, sim: R.opt.sim || 0, n: list.length, g, w, b, pts: Math.round(pts * 100) / 100, min: mins }]).slice(-200);
  save();
  $("rtitle").textContent = R.opt.label;
  const proj = projectToExam(pts, list.length);
  $("rsub").textContent = R.opt.sim
    ? `Sull'esame vero (33 domande) questo ritmo vale circa ${fmt(Math.round(proj * 10) / 10)} punti. Il piano chiede almeno 28 in SIM2 e SIM3.`
    : `${cut}Riportato su 33 domande: circa ${fmt(Math.round(proj * 10) / 10)} punti. ${mins ? `Tempo: ${mins}′ (${fmt(Math.round(mins * 60 / list.length))}″ a domanda; all'esame circa 110″).` : ""}`;
  $("rscore").innerHTML = [["Punti", fmt(pts)], ["Giuste", g], ["Sbagliate", w], ["In bianco", b]].map(([l, v]) => `<div><b>${v}</b><span>${l}</span></div>`).join("");
  $<HTMLButtonElement>("retryWrong").disabled = !w;
  $("retryWrong").onclick = () => start(shuffle(R.list.filter(q => R.ans[q.n] && R.ans[q.n] !== q.a)), { label: "Rifai gli sbagliati" });
  $("rlist").innerHTML = list.map((q, i) => {
    const a = R.ans[q.n], cls = !a ? "" : a === q.a ? "ok" : "ko";
    return `<details class="rv ${cls}"><summary><span class="mono" style="color:var(--muted)">${i + 1}. Es. ${q.n}</span> ${esc(q.q)}
      <div class="ans">${a ? `Tua: <b>${a}</b> · ` : "In bianco · "}Giusta: <b>${q.a}</b> — ${esc(q.o[q.a])}</div></summary>${solHTML(q, a) || '<p class="note">Nessuna spiegazione disponibile.</p>'}</details>`;
  }).join("");
  show("results");
}

/** Wiring done once at start-up, in the original order (called by main-claude.ts). */
export function initQuiz() {
  $("skip").onclick = () => {
    const q = R.list[R.i];
    if (R.opt.sim) { if (R.ans[q.n]) { delete R.ans[q.n]; renderQ(); } else next(); return; }
    R.ans[q.n] = null; renderQ();
  };
  $("next").onclick = next;
  $("prev").onclick = prev;
  /* swipe on phone: left = next (only if allowed), right = previous */
  (function () {
    let x0 = null, y0 = 0;
    $("quiz").addEventListener("touchstart", e => { if (e.touches.length !== 1) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    $("quiz").addEventListener("touchend", e => {
      if (x0 === null || !R) return;
      const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      if (dx < 0) { if (canGoOn()) next(); } else prev();
    }, { passive: true });
  })();
  $("quit").onclick = () => {
    const answered = Object.keys(R.ans).length;
    if (R.opt.sim && answered) { $("quitConfirm").hidden = false; return; } // B02: never drop a simulation silently
    clearInterval(timerId); if (answered) finish(true); else leave();
  };
  $("quitNo").onclick = () => { $("quitConfirm").hidden = true; };
  $("quitSubmit").onclick = () => { $("quitConfirm").hidden = true; finish(); };
  $("quitDrop").onclick = leave;
  document.addEventListener("keydown", e => {
    if ($("quiz").hidden || !$("scena").hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toUpperCase();
    const q = R.list[R.i];
    if ("ABCDE".includes(k) && k.length === 1 && q.o[k]) answer(k);
    else if ("12345".includes(k) && k.length === 1) { const key = "ABCDE"[+k - 1]; if (q.o[key]) answer(key); }
    else if (e.key === "Enter" && !$("next").hidden && !(document.activeElement && document.activeElement.tagName === "BUTTON")) next();
    else if (e.key === "ArrowRight" && canGoOn()) next();
    else if (e.key === "ArrowLeft") prev();
  });

  $("home2").onclick = () => { show("home"); renderHome(); };

}
