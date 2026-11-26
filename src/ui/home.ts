import { shuffle } from "../core/random";
import { examPick } from "../core/score";
import type { LayerId, Quiz, TopicId } from "../../shared/content-types";
import type { Mix } from "../core/challenge";
import { QUIZ, TOPICS, TL, CO_CHAPTERS, SUBJ_LEVELS } from "./data";
import { S, pool, hist, isSaved, challengePick, isWrongNow, mergeIn, resetAll, sessions, setPref } from "./store";
import { $, esc, fmt, rich, toast } from "./dom";
import { SUBJECTS } from "../../shared/subjects";
import { SUBJECT } from "./subject";
import { show } from "./nav";
import { start } from "./quiz";
import { coRead, openCorso } from "./corso";
import { exCounts, openEsercizi } from "./esercizi";

/* ---------- home ---------- */
const TOPIC_ENTRIES = Object.entries(TOPICS) as [TopicId, [string, string]][];
const MODE_LABEL: Record<string, string> = { rand: "Quiz a caso", wrong: "Ripasso degli errori", new: "Quiz mai visti", exam: "Domande d'esame", saved: "Quiz salvati" };
export function renderHome(): void {
  const all = pool();
  const seen = all.filter(q => hist(q.n));
  const ok = seen.filter(q => hist(q.n)?.last === "ok").length;
  const wrong = all.filter(q => isWrongNow(q.n));
  $("stats").innerHTML =
    `<div class="stat"><b>${seen.length}<span style="font-size:14px;color:var(--muted);font-weight:400"> / ${all.length}</span></b><span>quiz visti</span></div>` +
    `<div class="stat"><b>${seen.length ? Math.round(ok / seen.length * 100) + "%" : "–"}</b><span>giusti all'ultimo tentativo</span></div>` +
    `<div class="stat"><b style="color:${wrong.length ? "var(--ko)" : "inherit"}">${wrong.length}</b><span>da ripassare</span></div>`;
  $("count").innerHTML = [10, 20, 33].map(c => `<button type="button" data-c="${c}" aria-pressed="${S.prefs.count === c}">${c}</button>`).join("");
  $("count").querySelectorAll<HTMLElement>("button").forEach(b => b.onclick = () => { setPref({ count: +b.dataset.c! }); renderHome(); });
  const unseen = all.filter(q => !hist(q.n));
  const exam = all.filter(q => q.ex);
  const saved = QUIZ.filter(q => isSaved(q.n) && (!S.prefs.keepSim || !q.sim)); // B11: simulations kept aside stay aside
  const hardPick = challengePick(all, S.prefs.count); // B12: the line shows the mix of this very pick
  const modes = [
    ["lead", "rand", `${S.prefs.count} quiz a caso`, "Da tutti gli argomenti, con la soluzione subito dopo ogni risposta.", all.length],
    ["", "hard", "Modalità sfida", `Mescola ${hardPick.mix.weak} dove sbagli · ${hardPick.mix.due} da ripassare · ${hardPick.mix.new} nuovi. Un quiz giusto torna dopo 1, 3, 7, 14 e 30 giorni, uno sbagliato subito.`, all.length],
    ["", "wrong", "Ripassa gli errori", "I quiz sbagliati all'ultimo tentativo. Escono dalla lista quando li azzecchi.", wrong.length],
    ["", "new", "Mai visti", "Solo quiz che non hai ancora fatto.", unseen.length],
    ["", "exam", "Domande d'esame", "Solo quiz usciti davvero all'esame e confermati alla correzione.", exam.length],
    ["", "saved", "Salvati", "I quiz che hai salvato con la stellina durante l'allenamento.", saved.length]
  ];
  $("modes").innerHTML = modes.map(([cls, id, t, d, n]) => `<button type="button" class="mode ${cls}" data-m="${id}" ${n ? "" : "disabled"}><strong>${t}</strong><span>${d}</span><span class="count">${n} disponibili</span></button>`).join("");
  $("modes").querySelectorAll<HTMLElement>(".mode").forEach(b => b.onclick = () => {
    const m = b.dataset.m;
    const src = m === "wrong" ? wrong : m === "new" ? unseen : m === "exam" ? exam : m === "saved" ? saved : all;
    if (m === "hard") { start(hardPick, { label: "Modalità sfida" }); return; }
    start(shuffle(src).slice(0, S.prefs.count), { label: MODE_LABEL[m!] });
  });
  $("topics").innerHTML = TOPIC_ENTRIES.map(([t, [layer, name]]) => {
    const qs = all.filter(q => q.t === t), sn = qs.filter(q => hist(q.n)), okn = sn.filter(q => hist(q.n)?.last === "ok").length;
    const w = qs.length ? sn.length / qs.length * 100 : 0, g = sn.length ? okn / sn.length : 0;
    return `<button type="button" class="topic" data-t="${t}" style="--lc:var(--${TL[t]})"><span class="layer">${rich(layer)}</span>
      <span><span class="nm">${rich(name)}</span><span class="meter" title="Visti ${sn.length} su ${qs.length}; giusti ${okn}"><i style="width:${w * g}%;background:var(--ok)"></i><i style="width:${w * (1 - g)}%;background:var(--ko)"></i></span></span>
      <span class="num">${sn.length}/${qs.length}${sn.length ? ` · ${Math.round(g * 100)}%` : ""}</span></button>`;
  }).join("");
  $("topics").querySelectorAll<HTMLElement>(".topic").forEach(b => b.onclick = () => {
    const t = b.dataset.t as TopicId, qs = all.filter(q => q.t === t);
    const fresh = shuffle(qs.filter(q => !hist(q.n) || isWrongNow(q.n))), rest = shuffle(qs.filter(q => hist(q.n) && !isWrongNow(q.n)));
    start(fresh.concat(rest).slice(0, S.prefs.count), { label: TOPICS[t][1] });
  });
  if (SUBJECT.id === "reti") {
    $("sims").innerHTML = [1, 2, 3].map(k => {
      const done = sessions().filter(s => s.sim === k).slice(-1)[0];
      return `<button type="button" class="btn" data-s="${k}">SIM${k}${done ? ` · ultimo ${fmt(done.pts)} / 27` : ""}</button>`;
    }).join("");
    $("sims").querySelectorAll<HTMLElement>("button").forEach(b => b.onclick = () => {
      const k = +b.dataset.s!;
      start(shuffle(QUIZ.filter(q => q.sim === k)), { label: "Simulazione SIM" + k, sim: k, seconds: 50 * 60 });
    });
  } else renderExamSim();
  $<HTMLInputElement>("optVer").checked = S.prefs.onlyVer; $<HTMLInputElement>("optSim").checked = S.prefs.keepSim;
  $("optSim").closest("label")!.hidden = SUBJECT.id !== "reti"; // the simulations kept aside are Reti's SIM1-3
  renderToday(all, wrong, hardPick);
}
/* Subjects other than Reti: one simulation drawn at random from the verified quizzes, with the subject's exam rules. */
const pts = (x: number): string => fmt(x).replace("-", "−");
function renderExamSim(): void {
  const ex = SUBJECT.exam, pick = examPick(QUIZ, ex), done = sessions().filter(s => s.sim === 1).slice(-1)[0];
  $("allenaSub").textContent = `La raccolta di quiz del corso, con il punteggio dell'esame: +${pts(ex.right)} giusta, ${pts(ex.wrong)} sbagliata, ${pts(ex.blank)} in bianco.`;
  $("simNote").textContent = `${ex.questions} quiz in ${ex.minutes}′, estratti a caso tra quelli con la risposta verificata, senza vedere le risposte fino alla fine.` +
    (ex.pass === null ? "" : ` Superato con più di ${pts(ex.pass)} punti su ${pts(ex.questions * ex.right)}.`);
  $("sims").innerHTML = `<button type="button" class="btn" data-s="1" ${pick.list.length ? "" : "disabled"}>Simulazione d'esame${done ? ` · ultimo ${fmt(done.pts)} / ${fmt(ex.questions * ex.right)}` : ""}</button>` +
    `<p class="note" style="width:100%;margin-top:2px">${esc(pick.note)}</p>`;
  $("sims").querySelector<HTMLElement>("button")!.onclick = () => {
    const { list } = examPick(QUIZ, ex);
    if (list.length) start(list, { label: "Simulazione d'esame", sim: 1, seconds: ex.minutes * 60, exam: ex });
  };
}
export const LEVELS: [LayerId, string][] = SUBJ_LEVELS ?? [["gen", "Generale"], ["l1", "L1"], ["l2", "L2"], ["l3", "L3"], ["l4", "L4"], ["l7", "L7"]];
export const TODAY_IC = {
  hard: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
  wrong: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/>',
  sim: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M10 2h4"/>',
  ex: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M8 17l1-3 5.5-5.5 2 2L11 16z"/>'
};
/** Oggi's simulation row for subjects other than Reti: off, with the reason, when no verified quiz exists. */
function simRow(): [m: "sim", title: string, detail: string, n: string, enabled: number] {
  const ex = SUBJECT.exam, { list, note } = examPick(QUIZ, ex);
  return ["sim", "Simulazione d'esame", list.length ? `${list.length} quiz in ${ex.minutes}′` : note, "→", list.length];
}
// "Oggi": one main action (next unread chapter, else the challenge), three quick rows (four with the class exercises), progress per layer
export function renderToday(all: Quiz[], wrong: Quiz[], hardPick: Quiz[] & { mix: Mix }): void {
  const next = CO_CHAPTERS.find(c => c.body && !coRead(c.id)), nRead = CO_CHAPTERS.filter(c => coRead(c.id)).length;
  const read = `${nRead} / ${CO_CHAPTERS.length} capitoli letti`;
  $("nextUp").innerHTML = next
    ? `<small>Ti conviene fare adesso</small><b>Capitolo ${next.n} · ${rich(next.t)}</b><span>${read}. Poi i quiz del capitolo.</span><span class="go">Continua →</span>`
    : `<small>Ti conviene fare adesso</small><b>Modalità sfida · ${S.prefs.count} quiz</b><span>${read}. Ora allenati sui punti deboli.</span><span class="go">Inizia →</span>`;
  $("nextUp").onclick = () => { if (next) openCorso(next.id); else start(hardPick, { label: "Modalità sfida" }); };
  const rows: [m: keyof typeof TODAY_IC, title: string, detail: string, n: string | number, enabled: number][] = [
    ["hard", `Modalità sfida · ${S.prefs.count} quiz`, `${hardPick.mix.weak} deboli · ${hardPick.mix.due} da ripassare · ${hardPick.mix.new} nuovi`, "→", all.length],
    ["wrong", "Ripassa gli errori", "sbagliati all'ultimo tentativo", wrong.length, wrong.length],
    SUBJECT.id === "reti" ? ["sim", "Simulazione d'esame", "27 quiz in 50′", "→", 1] : simRow()
  ];
  const exc = SUBJECT.hasExercises ? exCounts() : null; // Fisica 2 only: Reti never counts exercises
  if (exc) rows.push(["ex", "Esercizi d'aula", `${exc.redo} da rifare · ${exc.done} ${exc.done === 1 ? "fatto" : "fatti"} su ${exc.total}`, exc.redo || "→", 1]);
  $("todo").innerHTML = rows.map(([m, t, d, n, ok]) => `<button type="button" data-m="${m}" ${ok ? "" : "disabled"}><span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true">${TODAY_IC[m]}</svg></span><span><b>${t}</b><small>${d}</small></span><span class="n${n === "→" ? " arr" : ""}">${n}</span></button>`).join("");
  $("todo").querySelectorAll<HTMLElement>("button").forEach(b => b.onclick = () => {
    if (b.dataset.m === "ex") { openEsercizi(null, { filter: exc?.redo ? "redo" : "todo" }); return; }
    if (b.dataset.m === "sim") { show("allena"); renderHome(); $("simH").scrollIntoView(); return; }
    $("modes").querySelector<HTMLElement>(`[data-m="${b.dataset.m}"]`)!.click();
  });
  $("levels").innerHTML = LEVELS.map(([k, name]) => {
    const qs = all.filter(q => TL[q.t] === k), okn = qs.filter(q => hist(q.n)?.last === "ok").length;
    const p = qs.length ? Math.round(okn / qs.length * 100) : 0;
    return `<div class="lv" style="--lc:var(--${k})"><b>${name}</b><span class="m"><i style="width:${p}%"></i></span><span class="pc">${p}%</span></div>`;
  }).join("") + `<p class="note" style="margin:2px 0 0">Quiz giusti all'ultimo tentativo, su tutti quelli ${SUBJ_LEVELS ? "dell'argomento" : "del livello"}.</p>`;
  if (SUBJ_LEVELS) $("levelsH").textContent = "Come vai, per argomento";
}

/* ---------- export of progress (phase 6.3) ----------
   Inside claude.ai a page cannot start a download itself: the downloads capability asks the viewer to confirm.
   Outside claude.ai (or if the capability is missing) a plain link download is used. */
export async function exportProgress(): Promise<void> {
  const d = new Date(), day = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const filename = "quiz-" + SUBJECT.id + "-progressi-" + day + ".json";
  const text = JSON.stringify({ app: SUBJECT.exportTag, exported: Date.now(), data: S }, null, 1);
  const downloads = window.claude ? await window.claude.use("downloads").catch(() => null) : null;
  if (downloads) {
    try { await downloads.save({ filename, data: text }); toast("File dei progressi salvato"); }
    catch (err) {
      const code = (err as { code?: string } | null)?.code;
      toast(code === "declined" ? "Esportazione annullata" : code === "rate_limited" ? "Aspetta un momento e riprova" : "Esportazione non disponibile qui");
    }
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" })); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast("File dei progressi scaricato");
}

/** Wiring done once at start-up, in the original order (called by main-claude.ts). */
export function initHome() {
  $("optVer").onchange = e => { setPref({ onlyVer: (e.target as HTMLInputElement).checked }); renderHome(); };
  $("optSim").onchange = e => { setPref({ keepSim: (e.target as HTMLInputElement).checked }); renderHome(); };
  $("reset").onclick = () => { $("resetConfirm").hidden = false; };
  $("resetNo").onclick = () => { $("resetConfirm").hidden = true; };
  /* ---------- export / import of progress (phase 6.3) ---------- */
  $("exportBtn").onclick = () => { void exportProgress(); };
  $("importBtn").onclick = () => $("importFile").click();
  $("importFile").onchange = async e => {
    const input = e.target as HTMLInputElement, f = input.files && input.files[0]; input.value = "";
    if (!f) return;
    let data = null, tag: unknown = null;
    try { const j = JSON.parse(await f.text()); tag = j && j.app; data = tag === SUBJECT.exportTag ? j.data : j; } catch (err) {}
    // a file of another subject is refused; a bare S (no tag, old exports) is Reti's
    const owner = Object.values(SUBJECTS).find(s => s.exportTag === tag) ?? (data && typeof data === "object" && !("app" in data) && "h" in data ? SUBJECTS.reti : null);
    if (owner && owner.id !== SUBJECT.id) { toast(`Questo file è di ${owner.name}: apri ${owner.name} per importarlo`); return; }
    const ok = data && typeof data === "object" && !Array.isArray(data) && data.h && typeof data.h === "object" && !Array.isArray(data.h);
    if (!ok) { toast("File non valido: serve un file esportato da questo sito"); return; }
    // merge, never overwrite: the same rules as the sync between devices
    mergeIn(data);
    renderHome(); document.dispatchEvent(new Event("themesync"));
    toast("Progressi importati e uniti a quelli che avevi");
  };
  $("resetYes").onclick = () => { resetAll(); $("resetConfirm").hidden = true; renderHome(); toast("Progressi azzerati"); };


  $("report").onclick = () => {
    const all = pool();
    const lines = TOPIC_ENTRIES.map(([t, [, name]]) => {
      const qs = all.filter(q => q.t === t), sn = qs.filter(q => hist(q.n)), okn = sn.filter(q => hist(q.n)?.last === "ok").length;
      return `- ${t} ${name}: visti ${sn.length}/${qs.length}${sn.length ? `, giusti ${Math.round(okn / sn.length * 100)}%` : ""}`;
    });
    const wrong = all.filter(q => isWrongNow(q.n)).map(q => q.n);
    const recent = sessions().slice(-5).map(s => `- ${new Date(s.at).toLocaleDateString("it-IT")} ${s.label}: ${fmt(s.pts)} su ${s.n} (${s.g} giuste, ${s.w} sbagliate, ${s.b} vuote)`);
    const txt = `Quizzario ${SUBJECT.name}, riepilogo del ${new Date().toLocaleDateString("it-IT")}:\n${lines.join("\n")}\nDa ripassare (${wrong.length}): ${wrong.join(", ") || "nessuno"}\nUltime sessioni:\n${recent.join("\n") || "- nessuna"}`;
    const done = () => toast("Riepilogo copiato: incollalo nella chat");
    const fallback = () => { const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) { toast("Copia non riuscita"); } ta.remove(); };
    try { navigator.clipboard.writeText(txt).then(done, fallback); } catch (e) { fallback(); }
  };

}
