import type { PanelData, SceneDef, Step, StepTable } from "./types";
import { $, esc } from "../dom";

/* ===== Scena 8 · Topologie (fase 4, blocco 3) ===== */
export const TOPO = { kind: "anu", n: 10 };
/** Options of the topology drawing: links to highlight or remove, nodes on, node radius, animated path. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TopoDraw = Record<string, any>;
export function topoGraph(kind: string, n: number) {
  const P: number[][] = [], E: number[][] = [], R = n > 7 ? 70 : 64, cx = 180, cy = 100;
  const circ = () => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + 2 * Math.PI * i / n; P.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); } };
  if (kind === "full") { circ(); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) E.push([i, j]); }
  else if (kind === "anu" || kind === "anb") { circ(); for (let i = 0; i < n; i++) E.push([i, (i + 1) % n]); }
  else if (kind === "chain") { for (let i = 0; i < n; i++) P.push([30 + 300 * i / Math.max(1, n - 1), 92]); for (let i = 0; i < n - 1; i++) E.push([i, i + 1]); }
  else if (kind === "star") { P.push([cx, cy]); for (let i = 1; i < n; i++) { const a = -Math.PI / 2 + 2 * Math.PI * (i - 1) / (n - 1); P.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); E.push([0, i]); } }
  return { P, E, dir: kind === "anu" };
}
export function topoDist(n: number, E: number[][], dir: boolean) {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of E) { adj[a].push(b); if (!dir) adj[b].push(a); }
  let sum = 0, cnt = 0;
  for (let s = 0; s < n; s++) { const d = Array(n).fill(-1); d[s] = 0; const q = [s];
    while (q.length) { const u = q.shift()!; for (const v of adj[u]) if (d[v] < 0) { d[v] = d[u] + 1; q.push(v); } }
    for (let t = 0; t < n; t++) if (t !== s) { sum += d[t]; cnt++; } }
  return sum / cnt;
}
export const TK: Record<string, string> = { full: "Maglia completa", anu: "Anello unidirezionale", anb: "Anello bidirezionale", chain: "Albero a catena", star: "Stella (albero)" };
export function topoInfo(kind: string, n: number): { g: ReturnType<typeof topoGraph>; rows: [string, string][] } {
  const g = topoGraph(kind, n), D = topoDist(n, g.E, g.dir), M = g.E.length * (g.dir ? 1 : 2);
  const f = (x: number) => (Math.round(x * 100) / 100).toString().replace(".", ",");
  return { g, rows: [["Canali", `${g.E.length}${g.dir ? " unidirezionali" : " bidirezionali"}`], ["Formula", ({ full: "N(N−1)/2", anu: "N", anb: "N", chain: "N−1", star: "N−1" } as Record<string, string>)[kind]],
    ["Distanza media D", f(D) + " canali"], ["Traffico massimo M·C/D", `${f(M / D)} · C`], ["Guasto di un canale", ({ full: "nessun problema: restano altri percorsi", anu: "la rete si blocca: c'è un solo verso", anb: "regge: si gira dall'altra parte", chain: "la rete si divide in due", star: "un nodo resta isolato (se si rompe il centro, tutti)" } as Record<string, string>)[kind]],
    ["Instradamento", ({ full: "facile: c'è il canale diretto", anu: "banale: c'è una sola strada", anb: "facile: destra o sinistra", chain: "facile: un solo percorso", star: "facile: tutto passa dal centro" } as Record<string, string>)[kind]]] };
}
export function topoPanel(pn: PanelData | undefined) {
  if (!pn) return "";
  const T = (x: number, y: number, t: string, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${t}</text>`;
  const draw = (P: number[][], E: number[][], o?: TopoDraw) => { o = o || {}; let s = `<defs><marker id="tpar" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#62a8ff"/></marker></defs>`;
    const key = (a: number, b: number) => Math.min(a, b) + "-" + Math.max(a, b), hl = new Set((o.hl || []).map(([a, b]: number[]) => key(a, b))), rm = new Set((o.rm || []).map(([a, b]: number[]) => key(a, b))), r = o.r || 10;
    const seg = ([a, b]: number[], st: string, mk?: string) => { const [x1, y1] = P[a], [x2, y2] = P[b], L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      return `<line x1="${x1 + ux * r}" y1="${y1 + uy * r}" x2="${x2 - ux * (r + (mk ? 2 : 0))}" y2="${y2 - uy * (r + (mk ? 2 : 0))}" ${st}${mk ? ' marker-end="url(#tpar)"' : ""}/>`; };
    for (const e of E) { const k = key(e[0], e[1]);
      s += rm.has(k) ? seg(e, `stroke="#ff6b6b" stroke-width="2" stroke-dasharray="4 3"`) : seg(e, `stroke="${hl.has(k) ? "#4fe0a8" : "#3a5a9a"}" stroke-width="${hl.has(k) ? 3 : 1.6}"`, o.dir); }
    for (const e of (o.add || [])) s += seg(e, `stroke="#ffb454" stroke-width="3"`);
    for (const e of (o.rm || [])) { const [x1, y1] = P[e[0]], [x2, y2] = P[e[1]]; s += T((x1 + x2) / 2 + 4, (y1 + y2) / 2 - 4, "✕", "font-size:13px;fill:#ff6b6b;font-weight:700"); }
    P.forEach(([x, y]: number[], i: number) => { const on = (o.on || []).includes(i);
      s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${on ? "#173f30" : "#16305e"}" stroke="${on ? "#4fe0a8" : "#62a8ff"}" stroke-width="1.5"/>` + (o.lab === false ? "" : T(x, y + 3.5, o.lab ? o.lab[i] : String(i + 1), "font-size:9px", "middle")); });
    if (o.path && !matchMedia("(prefers-reduced-motion: reduce)").matches) { const d = "M" + o.path.map((i: number) => P[i].join(",")).join(" L");
      s += `<circle r="5" fill="#ffb454"><animateMotion dur="${0.55 * (o.path.length - 1) + 0.6}s" repeatCount="indefinite" path="${d}"/></circle>`; }
    return s; };
  const lines = (ls: string[] | undefined, y0?: number) => (ls || []).map((l: string, k: number) => T(14, (y0 || 214) + k * 16, l, k === ls!.length - 1 ? "fill:#4fe0a8;font-weight:700" : "")).join("");
  let s = "";
  if (pn.k === "g") { const g = pn.P ? { P: pn.P, E: pn.E, dir: pn.dir } : topoGraph(pn.kind, pn.n);
    s += `<text class="wlab" x="14" y="16">${pn.top}</text>` + draw(g.P, pn.E2 || g.E, { dir: g.dir, hl: pn.hl, rm: pn.rm, add: pn.add, on: pn.on, path: pn.path, lab: pn.lab }) + lines(pn.lines); }
  else if (pn.k === "hops") { const n = pn.n, X0 = 40, W = 290, bw = W / (n - 1);
    s += `<text class="wlab" x="14" y="16">${pn.top}</text>` + draw(topoGraph("anu", n).P, topoGraph("anu", n).E, { dir: true, on: [0], path: [0, 1, 2, 3, 4, 5] });
    for (let d = 1; d < n; d++) { const h = d * 5, x = X0 + (d - 1) * bw;
      s += `<rect x="${x + 3}" y="${232 - h}" width="${bw - 6}" height="${h}" rx="2" fill="${d === 5 ? "#173f30" : "#16305e"}" stroke="${d === 5 ? "#4fe0a8" : "#62a8ff"}"/>` + T(x + bw / 2, 244, String(d), "font-size:9px;fill:var(--st-mut)", "middle"); }
    s += T(14, 258, "salti dal nodo 1 verso i nodi 2…10 (uno per barra)", "font-size:9.5px;fill:var(--st-mut)") + lines(pn.lines, 276); }
  else if (pn.k === "cap") { s += `<text class="wlab" x="14" y="16">${pn.top}</text>`;
    pn.bars.forEach(([lab, M, D, v]: [string, number, number, number], k: number) => { const y = 40 + k * 62, w = Math.min(320, v / pn.max * 320);
      s += T(14, y, lab, "font-size:10.5px;font-weight:700") + T(14, y + 14, `${M} canali unidirezionali · D = ${String(D).replace(".", ",")}`, "fill:var(--st-mut)") +
        `<rect x="14" y="${y + 22}" width="${w}" height="16" rx="3" fill="${k === pn.best ? "#173f30" : "#16305e"}" stroke="${k === pn.best ? "#4fe0a8" : "#62a8ff"}"/>` + T(w > 260 ? 8 + w : 20 + w, y + 34, `${String(v).replace(".", ",")} · C`, "font-size:9.5px" + (w > 260 ? ";font-weight:700" : ""), w > 260 ? "end" : ""); });
    s += lines(pn.lines, 236); }
  else if (pn.k === "two") { const L = topoGraph("anb", 6), R2 = topoGraph("chain", 6);
    const sh = (P: number[][], dx: number, sc: number) => P.map(([x, y]) => [180 + (x - 180) * sc + dx, 100 + (y - 100) * sc]);
    const PL = sh(L.P, -88, .82), PR = [[195, 62], [195, 142], [240, 102], [285, 102], [330, 67], [330, 137]];
    s += `<text class="wlab" x="14" y="16">${pn.top}</text>` + T(92, 186, "T1: anello, D = 1,8", "font-size:9.5px", "middle") + T(262, 186, "T2: D ≈ 2,07", "font-size:9.5px", "middle");
    s += draw(PL, L.E, { r: 9, on: [0, 3], hl: [[0, 1], [1, 2], [2, 3]], path: [0, 1, 2, 3] });
    s += draw(PR, [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 5]], { r: 9, on: [0, 1], hl: [[0, 1]], lab: ["1", "4", "2", "3", "5", "6"] });
    s += lines(pn.lines, 214); }
  else if (pn.k === "calc") { const I = topoInfo(TOPO.kind, TOPO.n);
    s += `<text class="wlab" x="14" y="16">${TK[TOPO.kind].toUpperCase()} · N = ${TOPO.n}</text>` + draw(I.g.P, I.g.E, { dir: I.g.dir, r: TOPO.n > 8 ? 9 : 10 }) +
      I.rows.slice(0, 4).map(([a, b], k) => T(14, 214 + k * 16, a, "fill:var(--st-mut)") + T(150, 214 + k * 16, b, k === 3 ? "fill:#4fe0a8;font-weight:700" : "")).join(""); }
  return s;
}
export const TOPOCALC = {
  html: () => `<div class="ipcalc"><label>Topologia<select id="tcK">${Object.entries(TK).map(([k, t]) => `<option value="${k}"${k === TOPO.kind ? " selected" : ""}>${t}</option>`).join("")}</select></label><label>Nodi N<input id="tcN" type="number" min="3" max="12" inputmode="numeric" value="${TOPO.n}"></label><div class="icout" id="tcOut">${topoCalcOut()}</div></div>`,
  bind() {
    const go = () => { const n = Math.round(+$<HTMLInputElement>("tcN").value); if (!(n >= 3 && n <= 12)) { $("tcOut").innerHTML = `<div class="icerr">Scegli N tra 3 e 12.</div>`; return; }
      TOPO.kind = $<HTMLSelectElement>("tcK").value; TOPO.n = n; $("tcOut").innerHTML = topoCalcOut(); if ($("scWin")) $("scWin").innerHTML = topoPanel({ k: "calc" }); };
    $("tcK").onchange = go; $("tcN").oninput = go;
  }
};
export function topoCalcOut() { return `<dl>${topoInfo(TOPO.kind, TOPO.n).rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>`; }
export const topo: SceneDef = (() => {
  const nodes = [{ id: "T", name: "Rete", short: "Rete", sub: "", x: -80, y: -80, icon: "none" }];
  const links: never[] = [];
  const SX = "Nessun pacchetto da analizzare: qui conta la forma della rete.";
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const TREE = { P: [[180, 34], [110, 84], [250, 84], [70, 140], [150, 140], [290, 140]], E: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]] };
  const MESH = { P: [[60, 50], [180, 34], [300, 50], [60, 140], [180, 150], [300, 140]], E: [[0, 1], [1, 2], [0, 3], [1, 3], [1, 4], [1, 5], [2, 5], [3, 4], [4, 5], [0, 4]] };
  const steps: Step[] = [
    { at: "T", sl: "maglia completa", title: "Maglia completamente connessa: tutti con tutti", pkt: [], sx: SX,
      pn: { k: "g", kind: "full", n: 5, on: [0, 2], hl: [[0, 2]], path: [0, 2], top: "MAGLIA COMPLETA, N = 5", lines: ["Ogni nodo ha N − 1 = 4 canali, uno per ogni altro nodo", "N · (N − 1) conta ogni canale due volte (da un capo e dall'altro)", "Canali = N(N − 1)/2 = 5 · 4 / 2 = 10"] },
      tb: tab("Maglia completa", [["Canali", "N(N−1)/2: tanti", true], ["Guasti", "ottima tolleranza: ci sono altri percorsi"], ["Instradamento", "facile: si usa il canale diretto"]]),
      text: "In una **maglia completamente connessa** ogni nodo ha un canale **diretto** verso **ogni** altro nodo.|Conto dei canali: ogni nodo ne ha N − 1, quindi N·(N − 1); ma così ogni canale bidirezionale è contato **due volte** (una per estremo), da cui **N(N − 1)/2**. Con 5 nodi sono 10, con 10 nodi già 45: il numero di canali è **elevato** e cresce col quadrato.|In cambio: **ottima tolleranza ai guasti** (se un canale si rompe si passa da un altro nodo) e **instradamento facile**: per raggiungere un nodo basta il canale diretto, a un salto." },
    { at: "T", sl: "maglia qualsiasi", title: "Maglia non completa: tanti percorsi, scelta difficile", pkt: [], sx: SX,
      pn: { P: MESH.P, E: MESH.E, k: "g", on: [3, 2], hl: [[3, 1], [1, 2]], path: [3, 1, 2], top: "MAGLIA (NON COMPLETA), 6 NODI", lines: ["Da 4 a 3: 4-2-3, 4-1-2-3, 4-5-6-3, 4-5-2-6-3…", "Bisogna scegliere tra molti percorsi possibili", "Più robusta di un anello, ma instradamento più difficile"] },
      tb: tab("Maglia generica", [["Canali", "molti, non tutti"], ["Guasti", "buona tolleranza: percorsi alternativi"], ["Instradamento", "difficile: tanti percorsi da confrontare", true]]),
      text: "Nelle reti vere la maglia di solito **non** è completa: ogni nodo ha alcuni canali, e tra due nodi esistono **molti percorsi** diversi.|Questo dà una **buona tolleranza ai guasti**, ma rende l'**instradamento difficile**: un algoritmo di routing deve confrontare i percorsi e sceglierne uno.|Ecco perché un **anello** può essere **preferibile a una maglia**: il suo instradamento è molto più semplice. Non perché sia più robusto (non lo è) né perché porti voce e dati insieme o abbia percorsi bidirezionali (lo può fare anche una maglia)." },
    { at: "T", sl: "albero", title: "Albero: N − 1 canali, un solo percorso", pkt: [], sx: SX,
      pn: { P: TREE.P, E: TREE.E, k: "g", on: [3, 5], hl: [[3, 1], [1, 0], [0, 2], [2, 5]], path: [3, 1, 0, 2, 5], top: "ALBERO, N = 6", lines: ["6 nodi, 5 canali: sempre N − 1", "Tra 4 e 6 c'è un solo percorso: 4-2-1-3-6", "Rompi un canale e la rete si divide in due"] },
      tb: tab("Albero", [["Canali", "N − 1: il minimo per collegare tutti", true], ["Guasti", "cattiva tolleranza: si divide in due"], ["Instradamento", "facile: un solo percorso"]]),
      text: "Un **albero** collega tutti i nodi **senza cicli**. Con N nodi ha **sempre esattamente N − 1 canali**: è il **minimo** per tenere tutti collegati (basso numero di canali).|Tra due nodi esiste **un solo percorso**, quindi l'**instradamento è facile**: non c'è niente da scegliere.|Il prezzo è la **cattiva tolleranza ai guasti**: ogni canale è indispensabile, e se se ne rompe uno la rete si **divide in due** parti che non comunicano. Anche la **stella** è un albero: un centro collegato agli altri N − 1 nodi." },
    { at: "T", sl: "anello", title: "Anello: N canali, instradamento banale", pkt: [], sx: SX,
      pn: { k: "g", kind: "anu", n: 6, on: [0, 3], hl: [[0, 1], [1, 2], [2, 3]], path: [0, 1, 2, 3], top: "ANELLO UNIDIREZIONALE, N = 6", lines: ["N nodi, N canali: ogni nodo ha un successore", "Unidirezionale: una sola strada, si va sempre avanti", "Un canale rotto blocca l'anello unidirezionale"] },
      tb: tab("Anello", [["Canali", "N"], ["Instradamento", "banale: si passa al successivo", true], ["Guasti", "fragile (meno di una maglia)"]]),
      text: "Nell'**anello** ogni nodo è collegato al precedente e al successivo: N nodi, **N canali**, una catena chiusa.|In un anello **unidirezionale** i pacchetti girano sempre nello stesso verso: per arrivare a destinazione si passa al nodo **successivo** finché non si arriva. **Instradamento banale**: non c'è niente da decidere. In uno **bidirezionale** si sceglie solo il verso più corto.|La tolleranza ai guasti è **peggiore** di una maglia: con un canale rotto l'anello unidirezionale si interrompe, quello bidirezionale resta collegato ma come una catena." },
    { at: "T", sl: "togli un canale", title: "Anello meno un canale = albero", pkt: [], sx: SX,
      pn: { k: "g", kind: "anb", n: 6, rm: [[2, 3]], top: "ANELLO DI 6 NODI MENO UN CANALE", lines: ["Restano 6 − 1 = 5 canali per 6 nodi: cioè N − 1", "Tutti ancora collegati e nessun ciclo", "Quindi è un albero (a forma di catena)"] },
      tb: tab("Prima e dopo", [["Anello", "N canali, un ciclo"], ["Togli un canale", "N − 1 canali, tutti collegati"], ["Risultato", "albero (catena)", true]]),
      text: "Prendi un anello bidirezionale di N nodi (N canali) e **togli un canale**.|Restano **N − 1 canali**, i nodi sono ancora **tutti collegati** (si gira dall'altra parte) e **non c'è più nessun ciclo**: è proprio la definizione di **albero**, qui a forma di catena.|Non diventa una stella (manca un centro collegato a tutti), né resta un anello (il cerchio è aperto)." },
    { at: "T", sl: "aggiungi un canale", title: "Albero più un canale = ciclo", pkt: [], sx: SX,
      pn: { P: TREE.P, E: TREE.E, k: "g", add: [[4, 5]], hl: [[4, 1], [1, 0], [0, 2], [2, 5]], on: [4, 5], top: "ALBERO PIÙ UN CANALE (IN ARANCIONE)", lines: ["Tra 5 e 6 c'era già il percorso 5-2-1-3-6", "Il nuovo canale chiude un secondo percorso: un ciclo", "È un ciclo, ma non tutta la rete è un anello"] },
      tb: tab("Aggiungere un canale", [["Prima", "un solo percorso per coppia"], ["Dopo", "due percorsi tra 5 e 6: ciclo", true], ["Anello?", "solo in casi particolari"]]),
      text: "In un albero tra due nodi c'è **già** un percorso. Se aggiungi un canale tra due nodi non collegati direttamente, ne crei un **secondo**: percorso vecchio + canale nuovo formano un **ciclo**. Succede **sempre**.|Ma la topologia **non** diventa per forza un **anello**: qui il ciclo è 5-2-1-3-6-5, mentre il nodo 4 resta appeso fuori. Un anello vuol dire che **tutti** i nodi stanno sul cerchio.|Nella domanda «si crea sempre un anello» è quindi falsa, «si crea un ciclo» è vera." },
    { at: "T", sl: "catena → anello", title: "Esiste un albero che diventa un anello", pkt: [], sx: SX,
      pn: { k: "g", P: topoGraph("anb", 5).P, E: [[0, 1], [1, 2], [2, 3], [3, 4]], add: [[0, 4]], on: [0, 4], top: "ALBERO A CATENA, 5 NODI E 4 CANALI", lines: ["L'albero può essere una catena 1-2-3-4-5", "Colleghi gli estremi 1 e 5: tutti i nodi su un cerchio", "5 nodi, 5 canali, un ciclo che passa da tutti: anello"] },
      tb: tab("Catena + canale tra gli estremi", [["Prima", "5 nodi, 4 canali: albero"], ["Canale 1-5", "chiude il cerchio"], ["Dopo", "anello", true]]),
      text: "La domanda dice «**esiste almeno** una topologia ad albero» con 5 nodi e 4 canali: basta trovarne una.|Un albero può essere una **catena** 1-2-3-4-5. Aggiungendo il canale tra i due **estremi** (1 e 5, non collegati direttamente) il cerchio si chiude e **tutti** i nodi stanno sul ciclo: è un **anello**.|Non resta un albero (ora c'è un ciclo), non diventa una stella né una maglia completa (servirebbero 10 canali)." },
    { at: "T", sl: "distanza media", title: "Distanza media: anello unidirezionale di 10 nodi", pkt: [], sx: SX,
      pn: { k: "hops", n: 10, top: "ANELLO UNIDIREZIONALE, 10 NODI", lines: ["Dal nodo 1: 1, 2, …, 9 salti verso gli altri 9 nodi", "Media = (1 + 2 + … + 9) / 9 = 45 / 9 = 5"] },
      tb: tab("Distanza media", [["Destinazioni", "9 (tutti gli altri)"], ["Somma dei salti", "1 + … + 9 = 45"], ["Media", "45 / 9 = 5 canali", true]]),
      text: "La **distanza media** D è il numero medio di **canali attraversati** da un pacchetto, con traffico uniforme (ognuno manda a tutti gli altri la stessa quantità).|Anello **unidirezionale** di 10 nodi: dal nodo 1 si va solo avanti, quindi le 9 destinazioni distano **1, 2, …, 9** salti. Media = 45 / 9 = **5**. Per simmetria vale per ogni nodo.|Regola rapida per l'anello unidirezionale: D = N / 2. Su un anello bidirezionale si sceglie il verso più corto e D scende (circa N / 4); in una maglia completa D = 1." },
    { at: "T", sl: "traffico smaltito", title: "Meno distanza media, più traffico smaltito", pkt: [], sx: SX,
      pn: { k: "cap", top: "10 NODI, CANALI DA C BIT/S: TRAFFICO MASSIMO = M · C / D", max: 90, best: 2, bars: [["Anello unidirezionale", 10, 5, 2], ["Anello bidirezionale", 20, 2.78, 7.2], ["Maglia completa", 90, 1, 90]], lines: ["Ogni pacchetto occupa D canali: la capacità totale M · C", "si divide per D. A pari N, M e C: D più piccola", "→ più traffico smaltito"] },
      tb: tab("Traffico massimo ≈ M · C / D", [["M canali unidirezionali", "più canali → più traffico"], ["C capacità di ogni canale", "più capacità → più traffico"], ["D distanza media", "D più piccola → più traffico", true]]),
      text: "Con traffico **uniforme** e instradamento che lo distribuisce bene, ogni pacchetto **occupa D canali** lungo il percorso. La rete ha in tutto **M canali da C bit/s**, cioè una capacità totale M · C, ma ogni bit d'utente la usa D volte.|Quindi il traffico massimo smaltito è circa **M · C / D**. A **pari N, M e C**, se **D diminuisce** il traffico smaltito **aumenta**. Al contrario, diminuire C o M lo riduce, e N non compare.|Per questo, a pari nodi e canali, la topologia con **distanza media più piccola** smaltisce **più traffico** (sempre con traffico uniforme)." },
    { at: "T", sl: "dipende dal traffico", title: "Ma se il traffico non è uniforme…", pkt: [], sx: SX,
      pn: { k: "two", top: "TUTTO IL TRAFFICO VA DA 1 A 4", lines: ["T1 ha distanza media minore, ma 1 e 4 distano 3 salti", "In T2 i nodi 1 e 4 sono vicini di casa: 1 salto", "Chi smaltisce di più dipende da dove va il traffico"] },
      tb: tab("Distanza media e traffico", [["Traffico uniforme", "D minore → più traffico"], ["Traffico concentrato", "conta la distanza delle coppie che parlano"], ["In generale", "dipende dalla distribuzione", true]]),
      text: "La regola «D più piccola → più traffico» vale con traffico **uniformemente distribuito**: la distanza media è una media su **tutte** le coppie, pesate allo stesso modo.|Se il traffico è **concentrato** su poche coppie conta la distanza di **quelle** coppie. Qui tutto va da 1 a 4: in T1 (D media più piccola) sono a 3 salti, in T2 sono collegati direttamente. T2 smaltisce di più.|Quindi in generale, confrontando T1 e T2 con stessi N e canali, **dipende dalla distribuzione del traffico**: non è «sempre» vero né «indipendentemente dal traffico»." },
    { at: "T", sl: "prova tu", title: "Prova tu: canali e distanza media", pkt: [], sx: "Scegli topologia e numero di nodi qui sotto: il disegno sopra si aggiorna.", pn: { k: "calc" }, ui: TOPOCALC,
      text: "Scegli una topologia e un numero di nodi. Il disegno mostra la rete; qui sotto trovi numero di canali, distanza media (traffico uniforme, percorso più corto), traffico massimo M·C/D, cosa succede con un guasto e quanto è facile l'instradamento. Prova l'anello unidirezionale con 10 nodi (D = 5) e la maglia completa con N = 5 (10 canali)." }
  ];
  return { id: "topo", title: "Topologie", tag: "T1 · topologie", sub: "Maglia completa e non, albero, anello, stella: canali, guasti e instradamento; togliere e aggiungere canali; distanza media e traffico smaltito. Con un calcolatore.",
    nodes, links, steps, lanes: ["T"], topo: true, panel: st => topoPanel(st.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
