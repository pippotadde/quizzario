import type { PanelData, SceneDef, Step, StepTable } from "./types";
import { $, esc } from "../dom";

/* ===== Scena 14 · Codifiche di linea (fase 4, blocco 9) ===== */
export const LCN: Record<string, string> = { uni: "Unipolare (on-off)", nrz: "NRZ polare", rz: "RZ polare", ami: "Bipolare AMI", man: "Manchester" };
export function lcWave(code: string, bits: number[]) {
  let s = 1; const o = [];
  for (const b of bits) {
    if (code === "uni") o.push(b ? [1, 1] : [0, 0]);
    else if (code === "nrz") o.push(b ? [1, 1] : [-1, -1]);
    else if (code === "rz") o.push(b ? [1, 0] : [-1, 0]);
    else if (code === "ami") { if (b) { o.push([s, s]); s = -s; } else o.push([0, 0]); }
    else o.push(b ? [-1, 1] : [1, -1]);
  }
  return o;
}
export function lcInfo(code: string, bits: number[]) {
  const w = lcWave(code, bits).flat(); let tr = 0, run = 0, maxRun = 0, inSym = 0;
  for (let k = 1; k < w.length; k++) { if (w[k] !== w[k - 1]) { tr++; run = 0; if (k % 2) inSym++; } else { run++; maxRun = Math.max(maxRun, run); } }
  const dc = w.reduce((a, b) => a + b, 0) / w.length;
  return { tr, inSym, still: Math.ceil(maxRun / 2), dc, sym: code === "man" ? 2 : 1 };
}
export function codePanel(pn: PanelData | undefined) {
  if (!pn) return "";
  if (pn.k === "calc") pn = { code: LCC.code, bits: LCC.bits, lines: lcLines(LCC.code, LCC.bits) };
  const T = (x: number, y: number, t: unknown, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${esc(t)}</text>`;
  let s = "";
  if (pn.code) {
    const bits = pn.bits.split("").map(Number), N = bits.length, x0 = 40, W = 310, w = W / N, Y: Record<number, number> = { 1: 150, 0: 180, "-1": 210 };
    s += T(8, 104, LCN[pn.code], "fill:#f7d154;font-weight:700;font-size:11px");
    s += T(8, 153, "+V", "fill:var(--st-mut);font-size:9px") + T(8, 183, "0", "fill:var(--st-mut);font-size:9px") + T(8, 213, "−V", "fill:var(--st-mut);font-size:9px");
    s += `<line x1="${x0}" y1="180" x2="${x0 + W}" y2="180" stroke="#22325a"/>`;
    bits.forEach((b: number, k: number) => { s += `<line x1="${x0 + k * w}" y1="118" x2="${x0 + k * w}" y2="222" stroke="#22325a" stroke-dasharray="2 3"/>` + T(x0 + k * w + w / 2, 128, String(b), "font-family:var(--mono);font-weight:700;fill:var(--st-ink);font-size:11px", "middle"); });
    s += `<line x1="${x0 + W}" y1="118" x2="${x0 + W}" y2="222" stroke="#22325a" stroke-dasharray="2 3"/>`;
    const lv = lcWave(pn.code, bits).flat(); let d = "", prev: number | null = null;
    lv.forEach((l, k) => { const xa = x0 + k * w / 2, xb = xa + w / 2, y = Y[l]; d += prev === null ? `M${xa},${y}` : (prev !== y ? `L${xa},${y}` : ""); d += `L${xb},${y}`; prev = y; });
    s += `<path d="${d}" fill="none" stroke="#4fe0a8" stroke-width="2.4" stroke-linejoin="round"/>`;
    if (pn.mark) pn.mark.forEach(([a, b, lab]: [number, number, string]) => { s += `<rect x="${x0 + a * w + 1}" y="134" width="${(b - a + 1) * w - 2}" height="90" rx="5" fill="#ff6b6b" fill-opacity=".1" stroke="#ff6b6b" stroke-dasharray="4 3"/>` + T(x0 + (a + b + 1) * w / 2, 236, lab, "fill:#ff6b6b;font-size:9px", "middle"); });
  }
  if (pn.bars) {
    s += T(8, 104, "Bit rate di linea per 1 bit/s di informazione", "fill:#f7d154;font-weight:700;font-size:11px");
    pn.bars.forEach(([lab, r, hl]: [string, number, boolean], k: number) => { const y = 116 + k * 22, w = r * 100;
      s += T(8, y + 12, lab, `font-size:10px;fill:${hl ? "#4fe0a8" : "var(--st-ink)"};font-weight:${hl ? 700 : 400}`) + `<rect x="96" y="${y + 2}" width="${w}" height="13" rx="3" fill="${hl ? "#4fe0a8" : r >= 2 ? "#ff8fb1" : "#62a8ff"}" fill-opacity=".85"/>` + T(102 + w, y + 12, (r === 2 ? "2" : r.toFixed(r === 1 ? 0 : r < 1.1 ? 3 : 2)).replace(".", ",") + " ×", "font-family:var(--mono);fill:var(--st-ink)"); });
  }
  if (pn.spec) {
    const ax = (x: number, y: number, lab: string) => `<line x1="${x}" y1="${y}" x2="${x + 150}" y2="${y}" stroke="#7d8fb8"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - 80}" stroke="#7d8fb8"/>` + T(x + 150, y + 12, "f", "fill:var(--st-mut)", "end") + T(x, y + 12, "0", "fill:var(--st-mut)", "middle") + T(x + 75, y - 88, lab, "fill:#f7d154;font-weight:700", "middle");
    s += ax(16, 210, "Banda base") + `<path d="M16,140 C40,140 60,206 90,210 L16,210 Z" fill="#62a8ff" fill-opacity=".3" stroke="#62a8ff" stroke-width="2"/>` + T(30, 228, "intorno a 0 Hz", "fill:#62a8ff;font-size:9px");
    s += ax(196, 210, "Modulato") + `<path d="M226,210 C246,208 254,140 271,140 C288,140 296,208 316,210 Z" fill="#ffb454" fill-opacity=".3" stroke="#ffb454" stroke-width="2"/><line x1="271" y1="210" x2="271" y2="132" stroke="#ffb454" stroke-dasharray="3 3"/>` + T(271, 228, "intorno alla portante f₀", "fill:#ffb454;font-size:9px", "middle");
  }
  const n = (pn.lines || []).length, y0 = 300 - n * 15;
  (pn.lines || []).forEach((l: unknown, k: number) => s += T(10, y0 + k * 15, l, k === n - 1 ? "fill:#4fe0a8;font-weight:700" : "fill:var(--st-ink)"));
  return s;
}
export function lcLines(code: string, bitStr: string) {
  const i = lcInfo(code, bitStr.split("").map(Number));
  return [`Simboli per bit: ${i.sym} · transizioni: ${i.tr}`, i.still ? `Tratto più lungo senza transizioni: ${i.still} bit` : "Mai fermo: c'è sempre una transizione", Math.abs(i.dc) < 0.01 ? "Valor medio zero: niente componente continua" : `Valor medio ${i.dc > 0 ? "+" : ""}${i.dc.toFixed(2).replace(".", ",")} V: c'è componente continua`];
}
export const LCC = { code: "nrz", bits: "1011000010" };
export const CODECALC = {
  html: () => `<div class="ipcalc"><label>Bit (fino a 16)<input id="lcB" type="text" inputmode="numeric" autocomplete="off" value="${esc(LCC.bits)}"></label><label>Codifica<select id="lcC">${Object.entries(LCN).map(([k, t]) => `<option value="${k}"${k === LCC.code ? " selected" : ""}>${t}</option>`).join("")}</select></label><div class="icout" id="lcOut"></div></div>`,
  bind() {
    const go = () => { const b = $<HTMLInputElement>("lcB").value.replace(/\s/g, "");
      if (!/^[01]{1,16}$/.test(b)) { $("lcOut").innerHTML = `<div class="icerr">Scrivi da 1 a 16 bit, solo 0 e 1.</div>`; return; }
      LCC.bits = b; LCC.code = $<HTMLSelectElement>("lcC").value; $("lcOut").innerHTML = ""; if ($("scWin")) $("scWin").innerHTML = codePanel({ k: "calc" }); };
    $("lcB").oninput = go; $("lcC").onchange = go;
  }
};
export const linecode: SceneDef = (() => {
  const nodes = [{ id: "T", name: "Trasmettitore", short: "Tx", sub: "", x: 56, y: 46, icon: "pc" }, { id: "R", name: "Ricevitore", short: "Rx", sub: "", x: 304, y: 46, icon: "pc" }];
  const links = [{ id: "T-R", a: "T", b: "R" }];
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const B = "1011000010";
  const BARS = [["NRZ, AMI", 1], ["64B66B", 66 / 64, 1], ["4B5B", 1.25], ["8B10B", 1.25], ["12B15B", 1.25], ["Manchester", 2]];
  const W = (code: string, mark: (string|number)[][]|null, lines: string[], extra: { sl: string; title: string; sx?: string; tb: StepTable[]; text: string; }) => Object.assign({ at: "T", pkt: [], sx: "Nessuna trama: qui conta solo la forma del segnale.", pn: { code, bits: B, mark, lines } }, extra);
  const steps: Step[] = [
    W("nrz", null, ["Bit → segnale elettrico (o luminoso) sul mezzo", "Il ricevitore deve ritrovare l'orologio dalle transizioni"], { sl: "cos'è", title: "Codifica di linea: dai bit al segnale", sx: "Nessuna trama: qui guardiamo il segnale fisico.",
      tb: tab("Cosa si chiede a una codifica di linea", [["Sincronismo", "transizioni frequenti: il ricevitore ci aggancia il suo orologio", true], ["Niente componente continua", "valor medio zero: passa nei trasformatori e nei condensatori"], ["Banda", "meno simboli per bit = bit rate di linea più basso"], ["Rilevare errori", "alcune codifiche vietano certe sequenze"]]),
      text: "Il livello fisico trasforma i bit in un **segnale in banda base** sul mezzo: livelli di tensione sul rame, accensione e spegnimento della luce in fibra. La regola che associa bit e livelli è la **codifica di linea**.|Il ricevitore non ha l'orologio del trasmettitore: lo ricava dalle **transizioni** del segnale. Senza transizioni per molti bit di fila perde il conto. Si vuole anche **niente componente continua** (valor medio zero) e un **bit rate di linea** il più basso possibile.|Usiamo sempre gli stessi bit, 1011000010: guarda come cambia il segnale da una codifica all'altra." }),
    W("uni", [[4, 7, "quattro 0: linea ferma a 0"]], ["Un simbolo per bit, nessun aumento di bit rate", "Valor medio diverso da zero: componente continua"], { sl: "unipolare", title: "Unipolare (on-off): 1 acceso, 0 spento",
      tb: tab("Unipolare", [["1 / 0", "+V / 0 V (in fibra: luce sì / luce no)"], ["Simboli per bit", "1"], ["Sincronismo", "perso con lunghe file di 0 (o di 1)", true], ["Componente continua", "sì"]]),
      text: "La più semplice: **1 = livello alto**, **0 = livello zero**. In fibra è l'**on-off keying**: luce accesa o spenta.|Un simbolo per bit, quindi il bit rate di linea è uguale a quello dell'informazione. Ma con **molti 0 di fila** la linea resta ferma e il ricevitore perde il sincronismo; e il valor medio non è zero." }),
    W("nrz", [[4, 7, "nessuna transizione"]], ["NRZ: il livello resta fisso per tutto il bit", "Bit uguali di fila → nessuna transizione"], { sl: "NRZ", title: "NRZ polare: +V per 1, −V per 0, senza tornare a zero",
      tb: tab("NRZ (Non Return to Zero)", [["1 / 0", "+V / −V per tutto il tempo di bit"], ["Simboli per bit", "1"], ["Transizione in ogni simbolo", "NO: bit uguali di fila restano piatti", true], ["Componente continua", "solo se 1 e 0 sono equilibrati"]]),
      text: "**NRZ polare** usa due livelli opposti: **+V per 1**, **−V per 0**, e il livello resta lo stesso **per tutto il tempo di bit** (Non Return to Zero).|Un simbolo per bit. Ma come l'unipolare, con **bit uguali di fila** il segnale è **piatto**: non garantisce una transizione in ogni tempo di simbolo." }),
    W("rz", null, ["RZ: a metà di ogni bit il segnale torna a 0", "Una transizione dentro ogni tempo di simbolo"], { sl: "RZ", title: "RZ: torna a zero a metà di ogni simbolo",
      tb: tab("RZ (Return to Zero) polare", [["1", "+V per metà bit, poi 0"], ["0", "−V per metà bit, poi 0"], ["Transizione in ogni simbolo", "SÌ: il ritorno a zero a metà", true], ["Prezzo", "impulsi lunghi metà bit: serve più banda"]]),
      text: "Nel **Return to Zero** l'impulso dura **metà del tempo di simbolo**, poi il segnale **torna a zero**. Nella versione polare (+V per 1, −V per 0) c'è quindi una **transizione dentro ogni tempo di simbolo**, qualunque sia il bit: il ricevitore non perde mai il sincronismo.|Fra NRZ, AMI, nBmB e RZ è l'**unica che garantisce** la transizione in ogni simbolo. Attenzione: nell'RZ **unipolare** lo 0 resta piatto a zero, quindi la garanzia vale per gli impulsi diversi da zero.|Il prezzo: impulsi più stretti occupano **più banda**." }),
    W("ami", [[4, 7, "zeri: linea ferma a 0"]], ["AMI: gli 1 alternano +V e −V, gli 0 sono a 0", "Valor medio zero, ma file di 0 senza transizioni"], { sl: "AMI", title: "Bipolare AMI: gli 1 si alternano",
      tb: tab("AMI (Alternate Mark Inversion)", [["0", "0 V"], ["1", "alternativamente +V e −V"], ["Componente continua", "nessuna: gli 1 si compensano"], ["Transizione in ogni simbolo", "NO: una fila di 0 è piatta", true], ["Bonus", "due 1 di fila con lo stesso segno = errore rilevato"]]),
      text: "Nella codifica **bipolare AMI** lo **0** è a zero e gli **1** si **alternano** tra +V e −V. Così il valor medio è zero: **niente componente continua**. E se il ricevitore vede due impulsi dello stesso segno di fila, c'è stato un **errore**.|Ma una **lunga fila di 0** resta piatta a zero: AMI **non garantisce** una transizione in ogni simbolo." }),
    W("man", null, ["Manchester: transizione a metà di OGNI bit", "Due simboli per bit: bit rate di linea doppio"], { sl: "Manchester", title: "Manchester: una transizione a metà di ogni bit, ma bit rate doppio",
      tb: tab("Manchester", [["1", "da basso ad alto a metà bit (convenzione 802.3)"], ["0", "da alto a basso a metà bit"], ["Sincronismo", "perfetto: una transizione in ogni bit"], ["Simboli per bit", "2: il bit rate di linea raddoppia", true]]),
      text: "In **Manchester** il bit sta nel **verso della transizione a metà bit**: 1 da basso ad alto, 0 da alto a basso (nella convenzione di Ethernet 802.3; altri usano quella opposta). Il sincronismo è perfetto e non c'è componente continua.|Ma ogni bit richiede **due simboli** (due mezzi livelli): a parità di bit di informazione il **bit rate di linea raddoppia**. È la codifica che chiede il bit rate **più elevato**: NRZ e unipolare non aggiungono nulla, 4B5B solo il 25%.|Ethernet a 10 Mbit/s la usava; dai 100 Mbit/s in su si è passati alle codifiche nBmB, più efficienti." }),
    { at: "T", sl: "nBmB", title: "Codifiche nBmB: n bit diventano m bit", pkt: [], sx: "Esempio di 4B5B: ogni gruppo di 4 bit diventa una parola di 5.",
      pn: { bars: BARS, lines: ["Fattore = m/n: 5/4 = 10/8 = 15/12 = 1,25", "64B66B: solo 66/64 ≈ 1,03, la più efficiente"] },
      tb: [{ id: "t", t: "4B5B, qualche parola", r: [["0000", "11110"], ["0001", "01001"], ["1000", "10010"], ["1111", "11101"], ["Regola", "mai più di 3 zeri di fila sulla linea", true]] }, { id: "f", t: "Fattore m/n", r: [["4B5B", "5/4 = 1,25 (+25%)"], ["8B10B", "10/8 = 1,25 (+25%)"], ["64B66B", "66/64 ≈ 1,03 (+3%)", true]] }],
      text: "Le **codifiche a blocchi nBmB** prendono **n bit** di informazione e li sostituiscono con una parola di **m bit** (m > n), scelta da una tabella in modo da avere **abbastanza transizioni** e niente sequenze lunghe di zeri. Dopo, la parola viene trasmessa per esempio in NRZ.|I bit in più costano: per trasmettere la stessa informazione il bit rate di linea va moltiplicato per **m/n**. 4B5B: 5/4 = 1,25. 8B10B: 10/8 = 1,25. **64B66B**: 66/64 ≈ **1,03**.|Quindi la più **efficiente** (bit rate meno elevato a parità di informazione) è **64B66B**. Nota: nBmB riduce le sequenze lunghe, ma **non garantisce** una transizione in ogni simbolo." },
    { at: "R", sl: "a parità di informazione", title: "A parità di informazione: conta solo m/n", pkt: [], sx: "Confronto numerico: nessuna trama.",
      pn: { bars: BARS.map(b => [b[0], b[1], b[0] === "4B5B" || b[0] === "8B10B" || b[0] === "12B15B"]), lines: ["12B15B, 4B5B, 8B10B: stesso fattore 1,25", "→ a parità di informazione, stesso bit rate di linea"] },
      tb: tab("Esempi con 100 Mbit/s di informazione", [["4B5B", "100 × 5/4 = 125 Mbit/s sulla linea"], ["8B10B", "100 × 10/8 = 125 Mbit/s"], ["12B15B", "100 × 15/12 = 125 Mbit/s", true], ["64B66B", "100 × 66/64 ≈ 103 Mbit/s"], ["Manchester", "200 Mbit/s (2 simboli per bit)"]]),
      text: "Per confrontare le codifiche basta il **rapporto m/n**, non quanto sono grandi n e m. **12B15B**, **4B5B** e **8B10B** hanno tutte rapporto **1,25** (15/12 = 5/4 = 10/8): a parità di informazione chiedono **lo stesso bit rate** di linea.|Con 100 Mbit/s di informazione sono 125 Mbit/s sulla linea (Fast Ethernet usa proprio 4B5B a 125 Mbaud). 64B66B ne chiede circa 103, Manchester 200.|Trappola d'esame: «quale richiede meno bit rate» con 12B15B, 4B5B e 8B10B nelle opzioni → **tutte lo stesso**." },
    { at: "T", sl: "banda base o modulato", title: "Codifica di linea o modulazione: quale mezzo", pkt: [], sx: "Spettri a confronto: nessuna trama.",
      pn: { spec: 1, lines: ["Radio: serve sempre una modulazione (portante)", "Rame: banda base (Ethernet) o modulato (DSL)", "Fibra: on-off in banda base o modulazioni (QAM)"] },
      tb: tab("Dove si usano", [["Mezzi elettrici", "codifiche di linea (Ethernet) e modulazioni (DSL)"], ["Radio", "solo modulazione: serve una portante per l'antenna"], ["Fibra ottica", "entrambe: on-off (banda base) e modulazioni coerenti (QAM)", true]]),
      text: "Una **codifica di linea** produce un segnale **in banda base**, con lo spettro intorno a 0 Hz. Una **modulazione digitale** sposta lo spettro intorno a una **portante** f₀.|Sulla **radio** serve sempre la modulazione: un'antenna non irradia bene un segnale in banda base. Sui **mezzi elettrici** si usano entrambe (Ethernet in banda base, DSL modulato).|In **fibra ottica** si usano **entrambe**: la classica accensione e spegnimento della luce (on-off, una codifica di linea) e, nei sistemi coerenti ad alta velocità, modulazioni come la **QAM**." },
    { at: "T", sl: "prova tu", title: "Prova tu: scrivi i bit e scegli la codifica", pkt: [], sx: "Scrivi i bit qui sotto: il disegno sopra si aggiorna.", pn: { k: "calc" }, ui: CODECALC,
      tb: tab("Cosa guardare", [["Tratti piatti", "dove il ricevitore rischia di perdere il sincronismo"], ["Valor medio", "zero = niente componente continua"], ["Simboli per bit", "2 solo in Manchester"]]),
      text: "Scrivi una sequenza di bit e scegli la codifica: il segnale sopra si ridisegna e sotto vedi transizioni, tratti piatti e componente continua.|Prova una lunga fila di 0 con NRZ, AMI e RZ, poi una fila di 1 con AMI e Manchester." }
  ];
  return { id: "linecode", title: "Codifiche di linea", tag: "T3 · livello fisico", sub: "Unipolare, NRZ, RZ, AMI e Manchester disegnati sugli stessi bit; sincronismo e componente continua; nBmB e bit rate di linea; banda base o modulazione. Con prova tu.",
    nodes, links, steps, lanes: ["T", "R"], topo: true, panel: st => codePanel(st.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
