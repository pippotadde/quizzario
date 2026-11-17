import { SCENES } from "./index";
import { shuffle } from "../../core/random";
import { QUIZ, BY } from "../data";
import { pool } from "../store";
import { $, esc, toast } from "../dom";
import { SUBJECT } from "../subject";
import { navSync } from "../nav";
import { start } from "../quiz";
import type { Quiz, SceneOpt } from "../../../shared/content-types";
import type { Frame, ResolvedScene, SceneFocus, SceneNode, SceneState, Step, Win } from "./types";
import { SL, SLN, LCOL, PK, SVGNS, ICON } from "./kit";

export let SC: SceneState | null = null;
let scTimer: ReturnType<typeof setTimeout> | null = null;
/** The open scene; only called while the scene console is in use. */
function cur(): SceneState {
  if (!SC) throw new Error("no scene open");
  return SC;
}
/** Node by id (a missing id is a bug in the scene data). */
/** Stack scenes: [node, layer] of a step that is not on the wire. */
function stackAt(st: Step): [string, number] {
  if (!Array.isArray(st.at)) throw new Error(`step "${st.title}": stack scenes need at = [node, layer]`);
  return st.at;
}
function nodeOf(sc: ResolvedScene, id: string | undefined): SceneNode {
  const n = sc.nodes.find(x => x.id === id);
  if (!n) throw new Error(`scene ${sc.id}: no node ${id}`);
  return n;
}
export const scMd = (s: string): string => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
export const scAtNode = (st: Step): string | undefined => Array.isArray(st.at) ? st.at[0] : st.at;
export function scResolve(id: string, opt?: SceneOpt | null): ResolvedScene {
  const base = SCENES[id];
  if (!("build" in base)) return base;
  const o = Object.assign({}, base.def, opt || {});
  return Object.assign({ id, title: base.title, tag: base.tag, sub: base.sub, vars: base.vars, opt: o }, base.build(o));
}
export function scQuizFor(id: string, opt: SceneOpt, i: number): Quiz[] {
  return QUIZ.filter(q => !q.dup && q.sc && q.sc.id === id && q.sc.step === i && (!q.sc.opt || Object.entries(q.sc.opt).every(([k, v]) => opt[k] === v)));
}
/* --- vista Rete --- */
export function scIcon(n: SceneNode): string { return `<g class="ic">${ICON[n.icon] || ""}</g>`; }
export function scBuildStack(sc: ResolvedScene): string {
  const Y: Record<number, number> = { 7: 82, 4: 126, 3: 170, 2: 214, 1: 258 }, nd = (id: string | undefined) => nodeOf(sc, id);
  let s = `<svg viewBox="0 0 360 302" class="scsvg" role="img" aria-label="Rete con le pile dei livelli">`;
  for (const l of sc.links) { const a = nd(l.a), b = nd(l.b);
    s += `<line class="lk" data-l="${l.id}" x1="${a.x + 48}" y1="${Y[1]}" x2="${b.x - 48}" y2="${Y[1]}"/><text class="lkname" x="${(a.x + b.x) / 2}" y="${Y[1] + 32}">${esc(l.name)}</text>`; }
  for (const n of sc.nodes) {
    s += `<g class="nd" data-n="${n.id}" transform="translate(${n.x - 30},26)"><circle class="glow" r="20"/>${scIcon(n)}</g><text class="nname" x="${n.x - 6}" y="24">${esc(n.name)}</text><text class="nsub" x="${n.x - 6}" y="37">${esc(n.sub)}</text>`;
    for (const L of [7, 4, 3, 2, 1]) {
      if (!(n.L || []).includes(L)) { if (L === 7) s += `<text class="nolay" x="${n.x}" y="${Y[7] + 14}">non arriva</text><text class="nolay" x="${n.x}" y="${Y[7] + 27}">ai livelli 4 e 7</text>`; continue; }
      s += `<g class="lay" data-n="${n.id}" data-L="${L}"><rect class="b" x="${n.x - 48}" y="${Y[L] - 17}" width="96" height="34" rx="7" style="stroke:${LCOL(L)}"/><rect class="t" x="${n.x - 48}" y="${Y[L] - 17}" width="96" height="34" rx="7" style="fill:${LCOL(L)}"/><text x="${n.x - 40}" y="${Y[L] + 4}">${L} ${SL[L]}</text></g>`;
    }
  }
  return s + `<g id="sctok" class="jump"><rect class="tokbg" x="-1" y="-9" width="34" height="18" rx="5"/><g id="sctokin"></g></g></svg>`;
}
export function scBuildTopo(sc: ResolvedScene): string {
  const nd = (id: string | undefined) => nodeOf(sc, id);
  let s = `<svg viewBox="0 0 360 310" class="scsvg" role="img" aria-label="Topologia della rete">`;
  const bus = sc.nodes.find(n => n.icon === "bus");
  for (const l of sc.links) {
    const a = nd(l.a), b = nd(l.b);
    if (b.icon === "bus") s += `<line class="lk" data-l="${l.id}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${a.y}"/>`;
    else s += `<line class="lk" data-l="${l.id}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
  }
  if (bus) s += `<line class="bus" x1="${bus.x}" y1="${(bus.y1 ?? 0) - 8}" x2="${bus.x}" y2="${(bus.y2 ?? 0) + 8}"/>`;
  for (const n of sc.nodes) {
    if (n.icon === "bus") { s += `<text class="nname" x="${n.x + 8}" y="${(n.y1 ?? 0) + 30}">Bus</text><text class="nsub" x="${n.x + 8}" y="${(n.y1 ?? 0) + 42}">mezzo condiviso</text>`; continue; }
    s += `<g class="nd" data-n="${n.id}" transform="translate(${n.x},${n.y})"><circle class="glow" r="24"/>${scIcon(n)}</g>` +
      (n.name ? `<text class="nname" x="${n.x}" y="${(n.y ?? 0) + 28}" text-anchor="middle">${esc(n.name)}</text>` : "") +
      (n.sub ? `<text class="nsub" x="${n.x}" y="${(n.y ?? 0) + 39}" text-anchor="middle">${esc(n.sub)}</text>` : "");
  }
  return s + (sc.arq || sc.panel ? `<g id="scWin"></g>` : "") + `<g id="scDots"></g></svg>`;
}
export function scWinSvg(w: Win): string {
  const row = (arr: Win["tx"], y: number, lab: string, wr: number[], rx: number) => { const n = arr.length, bw = n > 4 ? 36 : 46, gap = n > 4 ? 6 : 14, x0 = (360 - (n * bw + (n - 1) * gap)) / 2;
    let h = `<text class="wlab" x="${x0}" y="${y - 8}">${lab}</text>`;
    if (wr[1] >= wr[0]) h += `<rect class="wbr" x="${x0 + wr[0] * (bw + gap) - 4}" y="${y - 4}" width="${(wr[1] - wr[0] + 1) * (bw + gap) - gap + 8}" height="${bw + 8 > 44 ? 44 : 38}" rx="7"/>`;
    arr.forEach((b, k) => { const x = x0 + k * (bw + gap); h += `<g class="wb ${rx ? "r" : "t"}-${b.s}"><rect x="${x}" y="${y}" width="${bw}" height="30" rx="5"/><text x="${x + bw / 2}" y="${y + 19}" text-anchor="middle">${esc(b.l)}</text>${b.ix ? `<text class="wix" x="${x + bw / 2}" y="${y + 42}" text-anchor="middle">${b.ix}</text>` : ""}</g>`; });
    return h; };
  return row(w.tx, 126, "FINESTRA DI TRASMISSIONE", w.txw, 0) + row(w.rx, 212, "RICEVITORE", w.rxw, 1) +
    `<g class="wleg"><rect class="t-ack" x="14" y="280" width="9" height="9" rx="2"/><text x="27" y="288">confermata</text><rect class="t-sent" x="94" y="280" width="9" height="9" rx="2"/><text x="107" y="288">inviata, senza ACK</text><rect class="r-del" x="214" y="280" width="9" height="9" rx="2"/><text x="227" y="288">consegnata</text><rect class="r-buf" x="292" y="280" width="9" height="9" rx="2"/><text x="305" y="288">buffer</text></g>`;
}
export function scPathPts(sc: ResolvedScene, ids: string[]): number[][] {
  const nd = (id: string | undefined) => nodeOf(sc, id), pts: number[][] = [];
  ids.forEach((id, k) => { const n = nd(id);
    if (n.icon === "bus") { const p = nd(ids[k - 1]), q = nd(ids[k + 1]); pts.push([n.x, p.y ?? 0], [n.x, q.y ?? 0]); }
    else pts.push([n.x, n.y ?? 0]); });
  return pts;
}
export function scAnimate(sc: ResolvedScene, st: Step, jump?: boolean): void {
  const C = cur();
  const g = $("scDots"); if (!g) return; cancelAnimationFrame(C.raf); g.innerHTML = "";
  const its = (st.moves || []).map(m => {
    let pts = scPathPts(sc, m.p); if (m.lost) pts = [pts[0], [pts[0][0] + (pts[1][0] - pts[0][0]) * .55, pts[0][1] + (pts[1][1] - pts[0][1]) * .55]]; const seg = []; let L = 0;
    for (let k = 1; k < pts.length; k++) { const d = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(d); L += d; }
    const c = document.createElementNS(SVGNS, "circle"); c.setAttribute("r", "6.5"); c.setAttribute("class", "dot"); c.setAttribute("fill", PK[m.c][1]); g.appendChild(c);
    return { pts, seg, L, c, m };
  });
  const posAt = (it: (typeof its)[number], e: number): number[] => { let d = e * it.L; for (let k = 0; k < it.seg.length; k++) { if (d <= it.seg[k] || k === it.seg.length - 1) { const r = it.seg[k] ? Math.min(1, d / it.seg[k]) : 1; return [it.pts[k][0] + (it.pts[k + 1][0] - it.pts[k][0]) * r, it.pts[k][1] + (it.pts[k + 1][1] - it.pts[k][1]) * r]; } d -= it.seg[k]; } return it.pts[it.pts.length - 1]; };
  const done = () => its.forEach(it => { if (it.m.drop || it.m.lost) { it.c.classList.add("dropped"); const [x, y] = it.pts[it.pts.length - 1]; const t = document.createElementNS(SVGNS, "text"); t.setAttribute("class", "xmark"); t.setAttribute("x", String(x + 13)); t.setAttribute("y", String(y - 9)); t.textContent = "✕"; g.appendChild(t); } });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, dur = 1300 / C.speed, t0 = performance.now();
  const f = (now: number) => { const k = jump || reduce ? 1 : Math.min(1, (now - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    its.forEach(it => { const [x, y] = posAt(it, e); it.c.setAttribute("cx", String(x)); it.c.setAttribute("cy", String(y)); });
    if (k < 1) cur().raf = requestAnimationFrame(f); else done(); };
  C.raf = requestAnimationFrame(f);
}
export function scTokPos(sc: ResolvedScene, st: Step): number[] {
  const Y: Record<number, number> = { 7: 82, 4: 126, 3: 170, 2: 214, 1: 258 }, nd = (id: string | undefined) => nodeOf(sc, id);
  if (!st.wire) { const at = stackAt(st), n = nd(at[0]); return [n.x + 10, Y[at[1]]]; }
  const a = nd(st.dir?.[0]), b = nd(st.dir?.[1]);
  return [(a.x + b.x) / 2 - 17 + (b.x > a.x ? 8 : -8), Y[1] - 22];
}
/* --- vista Sequenza --- */
export function scBuildSeq(sc: ResolvedScene): string {
  const lanes = sc.lanes || [], n = lanes.length, gap = 340 / n, xs: Record<string, number> = Object.fromEntries(lanes.map((id, k) => [id, 10 + gap / 2 + k * gap]));
  const rowH = 34, top = 46, H = top + sc.steps.length * rowH + 6, nm = (id: string) => { const x = nodeOf(sc, id); return x.short || x.name.split(" ")[0]; };
  let s = `<svg viewBox="0 0 360 ${H}" class="scsvg" role="img" aria-label="Diagramma temporale"><defs>` +
    Object.entries(PK).map(([k, [, col]]) => `<marker id="scar-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${col}"/></marker>`).join("") + `</defs>`;
  for (const id of lanes) s += `<text class="nname" x="${xs[id]}" y="18" text-anchor="middle">${esc(nm(id))}</text><line class="lane" x1="${xs[id]}" y1="28" x2="${xs[id]}" y2="${H}"/>`;
  sc.steps.forEach((st, i) => {
    const y = top + i * rowH;
    s += `<g class="sq" data-i="${i}"><rect class="hit" x="0" y="${y - 4}" width="360" height="${rowH}" rx="6"/>`;
    if (st.fr) {
      const fr = st.fr, x1 = xs[fr.from], x2 = xs[fr.to], d = x2 > x1 ? 1 : -1, col = PK[fr.c][1];
      if (fr.lost) { const xm = x1 + (x2 - x1) * .55; s += `<line class="arr" x1="${x1}" y1="${y + 8}" x2="${xm}" y2="${y + 17}" style="stroke:${col}"/><text class="xmark" x="${xm + d * 8}" y="${y + 21}">✕</text>`; }
      else s += `<line class="arr ${fr.bc ? "bc" : ""}" x1="${x1}" y1="${y + 8}" x2="${x2 - d * 2}" y2="${y + 24}" style="stroke:${col}" marker-end="url(#scar-${fr.c})"/>`;
      for (const v of (fr.seen || [])) if (v !== fr.to && xs[v] !== undefined) { const yy = y + 8 + 16 * (xs[v] - x1) / (x2 - x1 || 1); const inside = (xs[v] - x1) * (xs[v] - x2) < 0; s += `<circle class="seen" cx="${xs[v]}" cy="${inside ? yy : y + 16}" r="3.5" style="stroke:${col}"/>`; }
      s += `<text x="${(x1 + x2) / 2}" y="${y + 9}" text-anchor="middle">${i + 1}. ${esc(st.sl)}</text>`;
    } else {
      const x = xs[scAtNode(st) ?? ""], right = x < 250, L = Array.isArray(st.at) ? st.at[1] : 0;
      s += `<circle cx="${x}" cy="${y + 14}" r="5.5" style="fill:${L ? LCOL(L) : "var(--st-acc)"}"/><text x="${right ? x + 10 : x - 10}" y="${y + 18}" text-anchor="${right ? "start" : "end"}">${i + 1}. ${esc(st.sl)}</text>`;
    }
    s += `</g>`;
  });
  return s + `</svg>`;
}
/* --- Packet Flow --- */
export function scPF(): string {
  const C = cur();
  const sc = C.sc, sn = sc.sniff.find(x => x.id === C.sniff) || sc.sniff[0];
  const rows = sc.steps.map((st, i) => [st, i] as const).filter((r): r is readonly [Step & { fr: Frame }, number] => !!r[0].fr && sn.test(r[0].fr));
  return `<div class="pfbar">Sniffer su <div class="grp2" id="scSniff">${sc.sniff.map(x => `<button type="button" data-sn="${x.id}" aria-pressed="${x === sn}">${esc(x.label)}</button>`).join("")}</div></div>` +
    (rows.length ? `<div class="pfwrap"><table class="pf"><thead><tr><th></th><th>N°</th><th>t (s)</th><th>Sorgente</th><th>Destinazione</th><th>Proto</th><th>Info</th></tr></thead><tbody>` +
    rows.map(([st, i], k) => { const fr = st.fr; return `<tr data-i="${i}" class="${i === C.i ? "cur" : i > C.i ? "fut" : ""}"><td><i style="background:${PK[fr.c][1]}"></i></td><td>${k + 1}</td><td>${fr.t}</td><td>${esc(fr.src)}</td><td>${esc(fr.dst)}</td><td>${fr.proto}</td><td>${esc(fr.info)}</td></tr>` +
      (fr.mac ? `<tr class="sub"><td></td><td></td><td></td><td colspan="4">MAC ${fr.mac[0]} → ${fr.mac[1]}</td></tr>` : ""); }).join("") + `</tbody></table></div>` : `<div class="pfempty">Nessuna trama vista da qui.</div>`) +
    `<div class="pfnote">Come in Wireshark: per le trame con IP si vedono gli indirizzi IP, per ARP i MAC. ${sc.topo ? "Scegli l'host: la tabella mostra solo le trame che arrivano davvero alla sua scheda." : "Scegli il link per vedere solo ciò che passa lì."}</div>`;
}
/* --- striscia, dettaglio, tabelle --- */
export function scStrip(st: Step, hl: Set<string>): string {
  if (!st.pkt.length) return `<div class="strip none">${esc(st.sx || "Nessun pacchetto in viaggio in questo passo: è una decisione dentro il nodo.")}</div>`;
  const segs: { k: string; L: number; b: number; gh?: number }[] = [], gh = (st.rm || []).map(k => ({ k, gh: 1, L: 2, b: k === "FCS" ? 4 : k === "Eth" ? 14 : 20 }));
  const pre = gh.filter(g => g.k !== "FCS"), post = gh.filter(g => g.k === "FCS");
  pre.forEach(g => segs.push(g)); st.pkt.forEach(p => segs.push(p)); post.forEach(g => segs.push(g));
  const off = pre.length;
  let h = `<div class="strip" style="grid-template-columns:${segs.map(p => Math.max(p.b, 12) + "fr").join(" ")}">` + segs.map((p, j) =>
    `<div class="sg ${p.gh ? "gh" : ""} ${(st.add || []).includes(p.k) ? "nw" : ""} ${hl.has("strip") || hl.has(p.k) ? "hl" : ""}" style="grid-column:${j + 1};background:${LCOL(p.L)}">${esc(p.k)}</div>`).join("");
  for (const [a, b, lab] of (st.br || [])) h += `<div class="br" style="grid-column:${a + off + 1} / ${b + off + 2}"></div><div class="bl" style="grid-column:${a + off + 1} / ${b + off + 2}">${esc(lab)}</div>`;
  return h + `</div>`;
}
export function scDet(st: Step, hl: Set<string>): string {
  const ch = new Set(st.ch || []);
  let h = st.tb && st.tb.length ? `<div class="tbs">${st.tb.map(t => `<div class="tb ${hl.has("tb") ? "hl" : ""}"><b>${esc(t.t)}</b>${t.r.length ? t.r.map(r => `<div class="${r[2] ? "nw" : ""}"><span>${esc(r[0])}</span><span>${esc(r[1])}${r[2] ? " ★" : ""}</span></div>`).join("") : "<em>vuota</em>"}</div>`).join("")}</div>` : "";
  h += st.rm && st.rm.length ? `<div class="gone">Tolto in questo passo: ${st.rm.map(k => (RM_NAME[k] || k)).join(", ")}</div>` : "";
  h += st.pkt.map(p => {
    const nw = (st.add || []).includes(p.k), whole = hl.has(p.k), anyHl = p.f.some(f => hl.has(p.k + "." + f[0]));
    const open = !(p.k === "HTTP" && st.pkt.length > 1) || whole || anyHl;
    return `<details ${open ? "open" : ""} class="${whole ? "hl" : ""}" style="--lc:${LCOL(p.L)}"><summary><b>${esc(p.name)}</b>${nw ? `<span class="tg nw">aggiunto ora</span>` : ""}${p.f.some(f => ch.has(p.k + "." + f[0])) ? `<span class="tg nw">cambiato</span>` : ""}<br><small>${esc(p.sum)}</small></summary><dl>` +
      p.f.map(([k, lab, v]) => { const key = p.k + "." + k, c = hl.has(key) ? "hl" : ch.has(key) ? "ch" : ""; return `<dt class="${c}">${esc(lab)}</dt><dd class="${c}">${esc(v)}</dd>`; }).join("") + `</dl></details>`;
  }).join("");
  return `<div class="det">${h || '<div class="gone">Nessun pacchetto in questo passo.</div>'}</div>`;
}
const RM_NAME: Record<string, string> = { Eth: "intestazione Ethernet", FCS: "coda FCS", IP: "intestazione IP", TCP: "intestazione TCP" };
/* --- apertura, passi, controlli --- */
export function scBuildAll(): void {
  const C = cur();
  const sc = C.sc;
  $("scTitle").textContent = sc.title; $("scTag").textContent = sc.tag + " · " + sc.steps.length + " passi";
  $("scVars").hidden = !sc.vars;
  $("scVars").innerHTML = (sc.vars || []).map(([k, lab, opts]) => `<span>${esc(lab)}</span><span class="grp">${opts.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${(sc.opt || {})[k] === v}">${esc(t)}</button>`).join("")}</span>`).join("");
  $("scVars").querySelectorAll<HTMLElement>("button").forEach(b => b.onclick = () => { scStop(); const o = Object.assign({}, cur().sc.opt, { [b.dataset.k!]: b.dataset.v! }); cur().sc = scResolve(cur().sc.id, o); cur().link = null; cur().sniff = cur().sc.defSniff || cur().sc.sniff[0].id; scBuildAll(); scGo(Math.min(cur().i, cur().sc.steps.length - 1), true); });
  $("scRete").innerHTML = sc.stack ? scBuildStack(sc) : scBuildTopo(sc);
  $("scSeq").innerHTML = scBuildSeq(sc);
  $("scSeq").querySelectorAll<HTMLElement>(".sq").forEach(g => g.onclick = () => { scStop(); scGo(+g.dataset.i!); });
  const used = new Set(sc.steps.map(s => s.fr?.c).filter(Boolean));
  $("scLegend").innerHTML = Object.entries(PK).filter(([k]) => used.has(k)).map(([, [n, c]]) => `<span><i style="background:${c}"></i>${n}</span>`).join("") + (sc.topo && sc.steps.some(s => (s.moves || []).some(m => m.drop || m.lost)) ? `<span>✕ = ${sc.arq || sc.lossy ? "persa" : "ricevuta e scartata"}</span>` : "");
  const o = sc.opt || {};
  $("scSteps").innerHTML = sc.steps.map((st, i) => { const nq = scQuizFor(sc.id, o, i).length;
    return `<li><button type="button" data-i="${i}"><span class="n">${i + 1}</span><span>${esc(st.title)}</span>${nq ? `<span class="q">${nq} quiz</span>` : ""}</button></li>`; }).join("");
  $("scSteps").querySelectorAll<HTMLElement>("button").forEach(b => b.onclick = () => { scStop(); scGo(+b.dataset.i!); $("scena").querySelector<HTMLElement>(".scbody")!.scrollTo({ top: 0, behavior: "smooth" }); });
}
export function openScene(id: string, step?: number, link?: SceneFocus | null, host?: HTMLElement | null): void {
  if (!SCENES[id]) return;
  scStop();
  if (host) host.appendChild($("scena").querySelector<HTMLElement>(".scin")!); else scDock();
  const opt = link && link.opt ? link.opt : (SC && SC.sc.id === id ? SC.sc.opt : null);
  const prev = SC;
  const sc = scResolve(id, opt);
  SC = { sc, i: 0, view: prev ? prev.view : "rete", speed: prev ? prev.speed : 1, raf: 0, sniff: sc.defSniff || sc.sniff[0].id, link: link || null };
  scBuildAll();
  if (!host) { $("scena").hidden = false; navSync(); }
  scTab(SC.view);
  scGo(step || 0, true);
}
export function scTab(v: SceneState["view"]): void {
  const C = cur();
  C.view = v;
  $("scTabs").querySelectorAll<HTMLElement>("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
  $("scRete").hidden = v !== "rete"; $("scSeq").hidden = v !== "seq"; $("scPF").hidden = v !== "pf";
  if (v === "pf") scRenderPF();
  if (v === "rete" && !C.sc.stack) scAnimate(C.sc, C.sc.steps[C.i], true);
}
export function scRenderPF(): void {
  $("scPF").innerHTML = scPF();
  $("scPF").querySelectorAll<HTMLElement>("tr[data-i]").forEach(r => r.onclick = () => { scStop(); scGo(+r.dataset.i!); });
  $("scPF").querySelectorAll<HTMLElement>("[data-sn]").forEach(b => b.onclick = () => { cur().sniff = b.dataset.sn!; scRenderPF(); });
}
export function scGo(i: number, jump?: boolean): void {
  const C = cur();
  const sc = C.sc; i = Math.max(0, Math.min(sc.steps.length - 1, i)); C.i = i;
  const st = sc.steps[i], lk = C.link && C.link.step === i ? C.link : null, hl = new Set(lk ? lk.hl : []);
  const atN = scAtNode(st);
  $("scRete").querySelectorAll<HTMLElement>(".nd").forEach(g => g.classList.toggle("on", g.dataset.n === atN));
  if (sc.stack) {
    $("scRete").querySelectorAll<HTMLElement>(".lay").forEach(g => g.classList.toggle("on", !st.wire && g.dataset.n === stackAt(st)[0] && +g.dataset.L! === stackAt(st)[1]));
    $("scRete").querySelectorAll<HTMLElement>(".lk").forEach(l => l.classList.toggle("on", st.wire === l.dataset.l));
    const tok = $("sctok"), [x, y] = scTokPos(sc, st);
    tok.classList.toggle("jump", !!jump || matchMedia("(prefers-reduced-motion: reduce)").matches);
    tok.style.transform = `translate(${x}px, ${y}px)`;
    if (jump) requestAnimationFrame(() => tok.classList.remove("jump"));
    const tot = st.pkt.reduce((s, p) => s + Math.max(p.b, 8), 0); let cx = 1;
    $("sctokin").innerHTML = st.pkt.map(p => { const w = 32 * Math.max(p.b, 8) / tot; const r = `<rect x="${cx}" y="-7" width="${Math.max(w - 1, 1.5)}" height="14" rx="2" style="fill:${LCOL(p.L)}"/>`; cx += w; return r; }).join("");
  } else {
    const on = new Set((st.moves || []).flatMap(m => m.p.slice(1).map((b, k) => [m.p[k], b])).flatMap(([a, b]) => [a + "-" + b, b + "-" + a]));
    $("scRete").querySelectorAll<HTMLElement>(".lk").forEach(l => l.classList.toggle("on", on.has(l.dataset.l!)));
    if (sc.arq && st.win) $("scWin").innerHTML = scWinSvg(st.win);
    if (sc.panel) $("scWin").innerHTML = sc.panel(st);
    if (C.view === "rete") scAnimate(sc, st, jump);
  }
  $("scSeq").querySelectorAll<HTMLElement>(".sq").forEach(g => { const k = +g.dataset.i!; g.classList.toggle("cur", k === i); g.classList.toggle("fut", k > i); });
  if (C.view === "pf") scRenderPF();
  $("scStrip").innerHTML = scStrip(st, hl);
  const node = sc.nodes.find(n => n.id === atN); // none when the packet is on the wire
  const nmOf = (id: string) => nodeOf(sc, id).name;
  const where = st.wire ? `sul filo · ${sc.links.find(l => l.id === st.wire)?.name}` : Array.isArray(st.at) ? `${node?.name} · livello ${st.at[1]} (${SLN[st.at[1]]})` : (st.fr ? `${nmOf(st.fr.from)} → ${nmOf(st.fr.to)}${st.fr.lost ? " · persa" : ""}` : node?.name);
  const qs = scQuizFor(sc.id, sc.opt || {}, i);
  $("scCap").innerHTML = `<div class="eb">Passo ${i + 1} di ${sc.steps.length} · ${esc(where)}</div><h3>${esc(st.title)}</h3>` +
    st.text.split("|").map(p => `<p>${scMd(p)}</p>`).join("") +
    (st.ui ? st.ui.html() : "") +
    (lk ? `<div class="scnote"><b>Il punto della domanda.</b> ${esc(lk.note)}</div>` : "") +
    (qs.length ? `<div class="scqz">Quiz su questo passo: ${qs.map(q => "Es. " + q.n).join(", ")} <button type="button" class="btn" id="scDoQ">Fai questi quiz</button></div>` : "");
  const dq = $("scDoQ"); if (dq) dq.onclick = () => scQuiz(qs, st.title);
  if (st.ui) st.ui.bind();
  $("scDet").innerHTML = scDet(st, hl);
  $("scSteps").querySelectorAll<HTMLElement>("button").forEach(b => { const k = +b.dataset.i!; b.classList.toggle("cur", k === i); b.classList.toggle("done", k < i); });
  $("scPos").textContent = `${i + 1}/${sc.steps.length}`;
  $<HTMLButtonElement>("scPrev").disabled = i === 0; $<HTMLButtonElement>("scNext").disabled = i === sc.steps.length - 1;
}
export function scQuiz(qs: Quiz[], title: string): void {
  const ids = new Set(qs.map(q => q.n)), list = pool(q => ids.has(q.n));
  if (!list.length) { toast("Nessun quiz disponibile con le impostazioni attuali"); return; }
  scClose(); start(shuffle(list), { label: "Scena · " + title });
}
export function scPlay(): void {
  const C = cur();
  if (scTimer) { scStop(); return; }
  if (C.i === C.sc.steps.length - 1) scGo(0, true);
  $("scPlay").textContent = "❚❚ Pausa";
  const tickS = () => { if (cur().i >= cur().sc.steps.length - 1) { scStop(); return; } scGo(cur().i + 1); scTimer = setTimeout(tickS, 3000 / cur().speed); };
  scTimer = setTimeout(tickS, 1000 / C.speed);
}
export function scStop(): void { if (scTimer) clearTimeout(scTimer); scTimer = null; if ($("scPlay")) $("scPlay").textContent = "▶ Play"; }
export function scClose(): void { scStop(); if (SC) cancelAnimationFrame(SC.raf); $("scena").hidden = true; scDock(); navSync(); }
/* Put the scene console back in its overlay if a course chapter borrowed it. */
export function scDock(): void {
  const box = document.querySelector<HTMLElement>(".scin"), home = $("scena") && $("scena").querySelector<HTMLElement>(".scbody");
  if (!box || !home || box.parentNode === home) return;
  scStop(); if (SC) cancelAnimationFrame(SC.raf);
  home.appendChild(box);
  document.querySelectorAll<HTMLElement>(".c-scene.on").forEach(x => x.classList.remove("on"));
}
export const scInChapter = () => !$("corso").hidden && !!document.querySelector<HTMLElement>(".c-scene.on .scin");
export function renderSceneList(): void {
  const scenes = SUBJECT.id === "reti" ? Object.values(SCENES) : []; // the scenes are Reti's
  $("scH").hidden = $("scList").hidden = !scenes.length;
  $("scList").innerHTML = scenes.map(sc => { const nq = QUIZ.filter(q => !q.dup && q.sc && q.sc.id === sc.id).length;
    return `<button type="button" class="sccard" data-open="${sc.id}"><strong>${esc(sc.title)}</strong><span>${esc(sc.sub)}</span><span>${esc(sc.tag)} · ${nq} quiz collegati</span><span class="go">Apri →</span></button>`; }).join("");
  $("scList").querySelectorAll<HTMLElement>("[data-open]").forEach(b => b.onclick = () => openScene(b.dataset.open!, 0));
}

/** Wiring done once at start-up, in the original order (called by main-claude.ts). */
export function initScenesEngine() {
  $("scBack").onclick = scClose;
  $("scPrev").onclick = () => { scStop(); scGo(cur().i - 1); };
  $("scNext").onclick = () => { scStop(); scGo(cur().i + 1); };
  $("scPlay").onclick = scPlay;
  $("scTabs").querySelectorAll<HTMLElement>("button").forEach(b => b.onclick = () => scTab(b.dataset.v as SceneState["view"]));
  $("scSpeed").querySelectorAll<HTMLElement>("button").forEach(b => b.onclick = () => { cur().speed = +b.dataset.s!; $("scSpeed").querySelectorAll<HTMLElement>("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
  document.addEventListener("keydown", e => {
    const full = !$("scena").hidden;
    if ((!full && !scInChapter()) || !SC || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "ArrowRight") { e.preventDefault(); scStop(); scGo(SC.i + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); scStop(); scGo(SC.i - 1); }
    else if (e.key === "Escape" && full) scClose();
  });
  // Swipe left/right on the scene console changes step (not on parts that scroll sideways).
  (function () {
    const box = document.querySelector<HTMLElement>(".scin")!;
    const sideScroll = (el: HTMLElement | null) => { for (; el && el !== box; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== "visible") return true; return false; };
    let x0: number | null = null, y0 = 0;
    box.addEventListener("touchstart", e => { if (e.touches.length !== 1 || sideScroll(e.target as HTMLElement)) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    box.addEventListener("touchend", e => {
      if (x0 === null || !SC) return;
      const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      scStop(); scGo(SC.i + (dx < 0 ? 1 : -1));
    }, { passive: true });
  })();
  document.addEventListener("click", e => { const b = (e.target as Element).closest && (e.target as Element).closest<HTMLElement>("[data-sc]"); if (!b) return; const q = BY[b.dataset.sc!]; if (q && q.sc) openScene(q.sc.id, q.sc.step, q.sc); });
  renderSceneList();

}
