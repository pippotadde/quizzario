import type { PanelData, SceneDef, Step, StepTable, Frame } from "./types";

/* ===== Scena 7 · Store-and-forward, ritardi e segmentazione (fase 4) ===== */
export function safPanel(pn: PanelData | undefined) {
  if (!pn) return "";
  const T = (x: number, y: number, t: string, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${t}</text>`;
  let s = "";
  if (pn.k === "tl") {
    const X0 = 70, X1 = 344, X = (t: number) => X0 + (t - pn.t0) / (pn.t1 - pn.t0) * (X1 - X0), n = pn.rows.length, gap = n <= 3 ? 34 : 22, Y0 = 132, AX = Y0 + (n - 1) * gap + 22;
    const K: Record<string, string[]> = { tx: ["#16305e", "#62a8ff"], ok: ["#173f30", "#4fe0a8"], wait: ["none", "#7d8fb8"], hl: ["#3d2a10", "#ffb454"] };
    s += `<text class="wlab" x="8" y="116">TEMPO</text>`;
    pn.rows.forEach((r: string, k: number) => { const y = Y0 + k * gap; s += T(8, y + 4, r, "font-size:9.5px;fill:var(--st-mut)") + `<line x1="${X0}" y1="${y + 9}" x2="${X1}" y2="${y + 9}" stroke="#1b2a4d"/>`; });
    for (const [r, a, b, kd, lab] of pn.bars) { const [f, st] = K[kd], y = Y0 + r * gap, w = Math.max(2, X(b) - X(a));
      s += `<rect x="${X(a)}" y="${y - 8}" width="${w}" height="${n <= 3 ? 16 : 14}" rx="3" fill="${f}" stroke="${st}" stroke-width="1.3"${kd === "wait" ? ' stroke-dasharray="3 2"' : ""}/>`;
      if (lab && w > lab.length * 5) s += T(X(a) + w / 2, y + 4, lab, "font-size:9px", "middle"); }
    for (const [t, lab] of (pn.marks || [])) s += `<line x1="${X(t)}" y1="${Y0 - 14}" x2="${X(t)}" y2="${AX}" stroke="#f7d154" stroke-dasharray="3 3"/>` + T(Math.min(X(t) + 4, 290), Y0 - 16, lab, "font-size:9.5px;fill:#f7d154");
    s += `<line x1="${X0}" y1="${AX}" x2="${X1}" y2="${AX}" stroke="#2a3e6e"/>` + pn.ticks.map((t: number) => T(X(t), AX + 12, String(t), "font-size:9px;fill:var(--st-mut)", "middle")).join("") + T(X1, AX + 24, pn.unit, "font-size:9px;fill:var(--st-mut)", "end");
    (pn.note || []).forEach((l: string, k: number) => s += T(8, 278 + k * 13 - ((pn.note.length - 1) * 13), l, `font-size:10px;fill:${k === pn.note.length - 1 ? "#4fe0a8" : "var(--st-ink)"}`));
  } else if (pn.k === "seg") {
    const tot = pn.pdus.reduce((a: number, [h, d]: number[]) => a + h + d, 0), gapPx = 3, W = 324 - gapPx * (pn.pdus.length - 1), sc = W / tot;
    s += `<text class="wlab" x="18" y="118">${pn.top}</text>`;
    let x = 18;
    pn.pdus.forEach(([h, d, lab]: [number, number, string], k: number) => { const wh = h * sc, wd = d * sc, last = k === pn.hl;
      s += `<rect x="${x}" y="126" width="${wh}" height="26" rx="2" fill="#3d2a10" stroke="#ffb454"/><rect x="${x + wh}" y="126" width="${wd}" height="26" rx="2" fill="${last ? "#173f30" : "#16305e"}" stroke="${last ? "#4fe0a8" : "#62a8ff"}"/>`;
      if (wd > 18) s += T(x + wh + wd / 2, 143, String(d), "font-size:8.5px", "middle");
      s += T(x + (wh + wd) / 2, 166, lab || String(h + d), `font-size:9px;fill:${last ? "#4fe0a8" : "var(--st-mut)"}`, "middle");
      x += wh + wd + gapPx; });
    s += `<g class="wleg"><rect x="18" y="180" width="10" height="8" rx="2" fill="#3d2a10" stroke="#ffb454"/><text x="32" y="187">PCI (intestazione)</text><rect x="140" y="180" width="10" height="8" rx="2" fill="#16305e" stroke="#62a8ff"/><text x="154" y="187">dati (SDU)</text></g>`;
    (pn.lines || []).forEach((l: string, k: number) => s += T(18, 214 + k * 16, l, k === pn.lines.length - 1 ? "fill:#4fe0a8;font-weight:700" : ""));
  } else if (pn.k === "cmp") {
    const big: [number, number, number, string, string][] = [[0, 0, 12, "tx", "12"], [1, 12, 24, "tx", "12"], [2, 24, 36, "tx", "12"]], sm: [number, number, number, string, string][] = [];
    for (let l = 0; l < 3; l++) for (let p = 0; p < 4; p++) sm.push([l, (l + p) * 3, (l + p) * 3 + 3, "ok", ""]);
    const X0 = 70, X1 = 344, X = (t: number) => X0 + t / 40 * (X1 - X0), row = (y: number, [r, a, b, k, lab]: [number, number, number, string, string]) => { const c = k === "ok" ? ["#173f30", "#4fe0a8"] : ["#16305e", "#62a8ff"];
      return `<rect x="${X(a)}" y="${y + r * 18 - 7}" width="${X(b) - X(a) - 1}" height="13" rx="2" fill="${c[0]}" stroke="${c[1]}"/>` + (lab ? T((X(a) + X(b)) / 2, y + r * 18 + 3, lab, "font-size:8.5px", "middle") : ""); };
    s += `<text class="wlab" x="8" y="114">1 PACCHETTO GRANDE (L/C = 12 MS PER SALTO)</text>`;
    ["S→N1", "N1→N2", "N2→D"].forEach((r, k) => s += T(8, 128 + k * 18, r, "font-size:9px;fill:var(--st-mut)") + T(8, 204 + k * 18, r, "font-size:9px;fill:var(--st-mut)"));
    big.forEach(b => s += row(124, b)); sm.forEach(b => s += row(200, b));
    s += `<text class="wlab" x="8" y="190">STESSI DATI IN 4 PACCHETTI DA 3 MS</text>`;
    s += `<line x1="${X(36)}" y1="112" x2="${X(36)}" y2="170" stroke="#62a8ff" stroke-dasharray="3 3"/>` + T(X(36) - 3, 176, "36", "fill:#62a8ff", "end");
    s += `<line x1="${X(18)}" y1="188" x2="${X(18)}" y2="246" stroke="#4fe0a8" stroke-dasharray="3 3"/>` + T(X(18) + 3, 254, "18", "fill:#4fe0a8");
    s += `<line x1="${X0}" y1="262" x2="${X1}" y2="262" stroke="#2a3e6e"/>` + [0, 10, 20, 30, 40].map(t => T(X(t), 274, String(t), "font-size:9px;fill:var(--st-mut)", "middle")).join("") + T(X1, 286, "ms (intestazioni trascurate)", "font-size:9px;fill:var(--st-mut)", "end");
  }
  return s;
}
export const saf: SceneDef = (() => {
  const nodes = [{ id: "S", name: "S", sub: "sorgente", x: 36, y: 54, icon: "pc" }, { id: "N1", name: "N1", sub: "commutatore", x: 130, y: 54, icon: "router" },
    { id: "N2", name: "N2", sub: "commutatore", x: 230, y: 54, icon: "router" }, { id: "D", name: "D", sub: "arrivo", x: 326, y: 54, icon: "server" }];
  const links = [{ id: "S-N1", a: "S", b: "N1" }, { id: "N1-N2", a: "N1", b: "N2" }, { id: "N2-D", a: "N2", b: "D" }];
  const SX = "Nessun pacchetto nuovo: qui si fanno i conti.";
  const pk = (L: string, sum: string, f?: string[][]|undefined) => [{ k: "PDU", L: 3, b: 30, name: "Pacchetto", sum, f: [["L", "Lunghezza L", L]].concat(f || []) }];
  const FR = (from: string, to: string, t: string, info: string): Frame => ({ from, to, c: "data", t, src: from, dst: to, proto: "PDU", info });
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const steps: Step[] = [
    { at: "S", sl: "trasmissione L/C", title: "Ritardo di trasmissione: L / C", pkt: pk("10.000 bit", "10.000 bit a 1 Mbit/s", [["C", "Bit rate del canale C", "1 Mbit/s"], ["tx", "Tempo di trasmissione L/C", "10 ms"]]),
      moves: [{ p: ["S", "N1"], c: "data" }], fr: FR("S", "N1", "0,000", "Pacchetto da 10.000 bit, 0–10 ms"),
      pn: { k: "tl", t0: 0, t1: 40, ticks: [0, 10, 20, 30, 40], unit: "ms", rows: ["S→N1"], bars: [[0, 0, 10, "tx", "L/C = 10 ms"]], note: ["Tempo di trasmissione = L / C = 10.000 bit / 1 Mbit/s", "Dipende da lunghezza L e bit rate C, non dalla distanza"] },
      tb: tab("Due ritardi diversi", [["Trasmissione L/C", "mettere tutti i bit sul canale"], ["Propagazione d/v", "il viaggio di un bit sul mezzo"]]),
      text: "Per mandare un pacchetto di **L bit** su un canale a **C bit/s** il trasmettitore impiega **L / C**: è il **ritardo di trasmissione**. Qui 10.000 bit a 1 Mbit/s = **10 ms**. Dipende **solo** da dimensione della PDU e bit rate.|La **distanza** entra in un altro ritardo, quello di **propagazione** (distanza / velocità del segnale, circa 5 µs per km in rame o fibra). Su 300 m sono circa 1,5 µs: trascurabile.|Quindi senza conoscere il bit rate non si può stimare quanto ci mette un pacchetto: 100 kbyte a 10 Mbit/s sono 80 ms per salto, a 10 Gbit/s 80 µs." },
    { at: "N1", sl: "store", title: "Store: il nodo aspetta tutto il pacchetto", pkt: pk("10.000 bit", "ricevuto tutto da N1, ora si inoltra"),
      moves: [{ p: ["N1", "N2"], c: "data" }], fr: FR("N1", "N2", "0,010", "N1 inoltra solo da 10 ms"),
      pn: { k: "tl", t0: 0, t1: 40, ticks: [0, 10, 20, 30, 40], unit: "ms", rows: ["S→N1", "N1→N2"], bars: [[0, 0, 10, "tx", "ricezione"], [1, 0, 10, "wait", "attesa"], [1, 10, 20, "tx", "inoltro"]], marks: [[10, "fine ricezione"]], note: ["Tempo in N1 ≥ L/C del canale d'ingresso", "Pacchetto più lungo → più tempo dentro ogni nodo"] },
      tb: tab("Dentro N1", [["Ricezione", "0 – 10 ms (deve arrivare tutto)"], ["Controllo errori e scelta dell'uscita", "a pacchetto completo"], ["Inoltro", "da 10 ms"]]),
      text: "**Store-and-forward**: il commutatore **riceve e memorizza tutto il pacchetto** (store), lo controlla e solo allora lo **inoltra** sul canale successivo (forward).|Quindi il tempo minimo che un pacchetto passa dentro un commutatore, anche senza code, **cresce con il numero di bit** del pacchetto: un'unità dati più grande ci mette di più a entrare, una più piccola meno. Non dipende dalla distanza sorgente-destinazione." },
    { at: "D", sl: "3 salti = 3·L/C", title: "Ogni nodo in più aggiunge un altro L/C", pkt: pk("10.000 bit", "arrivato a D dopo 3 salti"),
      moves: [{ p: ["N2", "D"], c: "data" }], fr: FR("N2", "D", "0,020", "N2 inoltra da 20 ms, arriva a 30 ms"),
      pn: { k: "tl", t0: 0, t1: 40, ticks: [0, 10, 20, 30, 40], unit: "ms", rows: ["S→N1", "N1→N2", "N2→D"], bars: [[0, 0, 10, "tx", "L/C"], [1, 10, 20, "tx", "L/C"], [2, 20, 30, "tx", "L/C"]], marks: [[30, "consegna 30 ms"]], note: ["3 canali → 3 · L/C (propagazione trascurata)", "Ogni nodo in più: + L/C, proporzionale a L"] },
      tb: tab("Tempo di consegna", [["Canali attraversati", "3"], ["Per canale", "L/C = 10 ms"], ["Totale", "30 ms", true]]),
      text: "Ogni commutatore ripete lo store, quindi il pacchetto viene **trasmesso per intero su ogni canale**: con 3 canali il tempo minimo è **3 · L/C** (più le propagazioni).|Ogni nodo in più sul percorso aggiunge un altro L/C: un ritardo **direttamente proporzionale alla dimensione del pacchetto**. Per questo, in store-and-forward, PDU grandi **aumentano** il ritardo complessivo." },
    { at: "N1", sl: "uscita 4 volte più veloce", title: "Canali a velocità diverse", pkt: pk("20 ms all'ingresso", "uscita 4 volte più veloce: 5 ms"),
      moves: [{ p: ["N1", "N2"], c: "data" }], fr: FR("N1", "N2", "0,035", "Inoltro a 4C: 35–40 ms"),
      pn: { k: "tl", t0: 10, t1: 50, ticks: [10, 20, 30, 40, 50], unit: "ms", rows: ["ingresso C", "uscita 4C"], bars: [[0, 15, 35, "tx", "15–35"], [1, 15, 35, "wait", "attesa"], [1, 35, 40, "ok", ""]], marks: [[40, "fine 40 ms"]], note: ["Ricezione 35 − 15 = 20 ms; uscita 20 / 4 = 5 ms", "Parte a 35 ms (store), finisce a 35 + 5 = 40 ms"] },
      tb: tab("Esempio", [["Ricezione", "15 → 35 ms (20 ms)"], ["Uscita 4 volte più veloce", "20 / 4 = 5 ms"], ["Fine inoltro", "40 ms", true]]),
      text: "Siccome il nodo memorizza il pacchetto intero, può **ritrasmetterlo a una velocità diversa** da quella con cui l'ha ricevuto: canali con bit rate diversi possono stare sullo stesso commutatore.|Esempio: ricezione da 15 a 35 ms, cioè 20 ms. L'uscita è **4 volte più veloce**, quindi lo stesso pacchetto dura 20 / 4 = **5 ms**. Inizia a 35 (fine dello store) e finisce a **40 ms**. La propagazione verso la destinazione non c'entra: si chiede quando finisce l'inoltro." },
    { at: "N1", sl: "2 pacchetti, uscita 2C", title: "Due pacchetti di fila, uscita più veloce", pkt: pk("10 ms ciascuno", "2 pacchetti, uscita 2 volte più veloce"),
      moves: [{ p: ["N1", "N2"], c: "data" }], fr: FR("N1", "N2", "0,040", "Secondo pacchetto 40–45 ms"),
      pn: { k: "tl", t0: 15, t1: 50, ticks: [20, 30, 40, 50], unit: "ms", rows: ["ingresso C", "uscita 2C"], bars: [[0, 20, 30, "tx", "P1"], [0, 30, 40, "tx", "P2"], [1, 30, 35, "ok", "P1"], [1, 40, 45, "ok", "P2"]], marks: [[45, "fine 45 ms"]], note: ["P1 esce 30–35; P2 arriva tutto a 40, esce 40–45", "Tra 35 e 40 l'uscita resta ferma"] },
      tb: tab("Esempio", [["P1", "entra 20–30, esce 30–35"], ["P2", "entra 30–40, esce 40–45"], ["Fine trasmissione", "45 ms", true]]),
      text: "Due pacchetti da 10 ms ciascuno arrivano uno dopo l'altro dal tempo 20. L'uscita va al **doppio della velocità**: ogni pacchetto dura 5 ms.|P1 è ricevuto tutto a 30, esce da 30 a 35. P2 arriva da 30 a 40: anche se l'uscita è libera da 35, il nodo deve **aspettare la fine di P2** (store). P2 esce da 40 a **45 ms**.|Errore tipico: sommare 20 + 10 + 10 + 5 + 5 = 50. Le uscite si sovrappongono alle ricezioni." },
    { at: "D", sl: "pacchetti piccoli: pipeline", title: "Pacchetti piccoli: i canali lavorano in parallelo", pkt: [], sx: SX, pn: { k: "cmp" },
      tb: tab("Stessi dati, 3 salti", [["1 pacchetto da 12 ms", "consegna a 36 ms"], ["4 pacchetti da 3 ms", "consegna a 18 ms", true]]),
      text: "Divido gli stessi dati in **4 pacchetti più piccoli**. Mentre N1 inoltra il primo, S sta già mandando il secondo: i canali lavorano **in parallelo**, come una catena di montaggio (pipeline).|Risultato: consegna a 18 ms invece di 36. Ecco perché in store-and-forward **pacchetti grandi aumentano il ritardo** e pacchetti piccoli lo riducono.|Pacchetti piccoli danno anche un **minore ritardo di pacchettizzazione** (si riempiono prima) e una **minore probabilità di perdere il pacchetto** per un errore: a parità di probabilità di errore sul bit, meno bit vuol dire meno probabilità che uno sia sbagliato." },
    { at: "N1", sl: "il prezzo: più PCI", title: "Il prezzo dei pacchetti piccoli: più intestazioni", pkt: [], sx: SX,
      pn: { k: "seg", top: "1200 BYTE: 1 PDU O 4 PDU, PCI 40 BYTE", pdus: [[40, 1200, "1240"], [40, 300, "340"], [40, 300, "340"], [40, 300, "340"], [40, 300, "340"]], lines: ["1 PDU: 40/1240 ≈ 3% PCI, 1 operazione per nodo", "4 PDU: 160/1360 ≈ 12% PCI, 4 operazioni per nodo", "Piccoli: meno ritardo; grandi: meno overhead"] },
      tb: tab("Grandi o piccoli?", [["Pacchetti piccoli", "pipeline, meno pacchettizzazione, meno perdite per errore"], ["Pacchetti grandi", "meno PCI in proporzione, meno operazioni per nodo"]]),
      text: "Ogni pacchetto porta la **sua intestazione** (PCI). Con pacchetti più piccoli la PCI pesa di più sul totale e ogni commutatore deve fare **più operazioni** (instradamento, controlli) per trasferire la stessa quantità di dati d'utente.|Pacchetti grandi hanno quindi **minore incidenza dell'informazione di controllo**. Ma la dimensione dell'intestazione non cresce con il pacchetto e la complessità dell'instradamento di ogni singola unità è la stessa.|La lunghezza scelta è un compromesso tra parallelizzazione, ritardo di pacchettizzazione e percentuale di informazione di controllo." },
    { at: "S", sl: "pacchettizzazione", title: "Ritardo di pacchettizzazione: il tempo per riempire la PDU", pkt: [], sx: SX,
      pn: { k: "tl", t0: 0, t1: 130, ticks: [0, 25, 50, 75, 100, 125], unit: "ms (voce a 64 kbit/s = 8 byte/ms)", rows: ["48 byte", "1000 byte"], bars: [[0, 0, 6, "ok", ""], [1, 0, 125, "hl", "125 ms per riempire 1000 byte"]], marks: [[6, "cella ATM: 6 ms"]], note: ["Ritardo = byte del campo dati / velocità sorgente", "Campo dati più piccolo → si riempie prima"] },
      tb: tab("Voce a 64 kbit/s (8 byte/ms)", [["Cella ATM, 48 byte", "6 ms", true], ["PDU da 1000 byte", "125 ms"]]),
      text: "Una sorgente lenta, come la **voce** (64 kbit/s, cioè 8 byte ogni ms), deve **riempire** il campo dati prima di poter spedire il pacchetto: è il **ritardo di pacchettizzazione**.|Con 1000 byte di dati servono 125 ms: troppi per una telefonata. Per ridurlo bisogna **ridurre la dimensione del campo dati** delle PDU, non cambiare intestazione, destinazione o protocollo di accesso.|Per questo **ATM** (B-ISDN) usa celle piccole, **48 byte di dati + 5 di intestazione**: 6 ms per riempirle, adatto al tempo reale. Il prezzo è un rapporto intestazione/dati peggiore." },
    { at: "S", sl: "segmentazione", title: "Segmentazione: quante PDU e quanto è grande l'ultima", pkt: [], sx: SX,
      pn: { k: "seg", top: "4800 BYTE, PDU DA 800 = 100 PCI + 700 DATI", hl: 6, pdus: [[100, 700, "800"], [100, 700, "800"], [100, 700, "800"], [100, 700, "800"], [100, 700, "800"], [100, 700, "800"], [100, 600, "700"]], lines: ["Dati per PDU = 800 − 100 = 700 byte", "6 PDU piene: 6 · 700 = 4200; restano 4800 − 4200 = 600", "Ultima PDU = 100 + 600 = 700 byte"] },
      tb: tab("Metodo", [["1. Dati per PDU", "dimensione PDU − PCI"], ["2. PDU piene", "quante ne entrano nei dati"], ["3. Ultima PDU", "PCI + dati rimasti", true]]),
      text: "Quando una SDU è più grande del massimo consentito, si **segmenta**: ogni pezzo diventa il campo dati di una PDU, con **la sua PCI**.|Metodo: (1) dati per PDU = dimensione massima − PCI; (2) quante PDU piene servono; (3) l'**ultima** porta i dati rimasti **più una PCI intera**.|Esempio: 4800 byte, PDU da 800 con PCI da 100. Ogni PDU porta 700 byte: 6 piene (4200), restano 600, ultima PDU = **700 byte**. Attenzione: la PCI non si toglie dal file, si aggiunge a ogni pezzo." },
    { at: "S", sl: "al contrario", title: "Al contrario: dall'ultima PDU alla PCI", pkt: [], sx: SX,
      pn: { k: "seg", top: "SDU 2000 BYTE, PDU MAX 1000, ULTIMA: 400 DATI", hl: 2, pdus: [[200, 800, "1000"], [200, 800, "1000"], [200, 400, "600"]], lines: ["Le PDU piene portano 2000 − 400 = 1600 byte di dati", "2 PDU piene da 800 di dati → PCI = 1000 − 800 = 200", "Ultima PDU = 200 + 400 = 600 byte"] },
      tb: tab("Esempio", [["Dati nelle PDU piene", "1600 = 2 · 800"], ["PCI", "1000 − 800 = 200 byte"], ["Ultima PDU", "600 byte", true]]),
      text: "Stesso metodo, al contrario. SDU di 2000 byte, PDU al massimo di 1000, e l'ultima porta 400 byte di dati.|Allora le PDU piene portano 2000 − 400 = **1600** byte di dati. Con 2 PDU piene sono 800 di dati ciascuna, quindi la **PCI è di 200 byte** (1000 − 800).|L'ultima PDU misura 200 + 400 = **600 byte**." },
    { at: "S", sl: "tempo dell'ultima", title: "Quanto ci mette l'ultima PDU", pkt: pk("700 byte = 5600 bit", "ultima PDU a 4 Mbit/s", [["tx", "L/C", "5600 / 4.000.000 = 1,4 ms"]]),
      moves: [{ p: ["S", "N1"], c: "data" }], fr: FR("S", "N1", "0,0036", "Ultima PDU, 700 byte, 1,4 ms"),
      pn: { k: "seg", top: "2200 BYTE, PDU DA 900 = 100 PCI + 800 DATI", hl: 2, pdus: [[100, 800, "900"], [100, 800, "900"], [100, 600, "700"]], lines: ["2 PDU piene: 1600 byte; restano 600 → ultima 700 byte", "700 byte · 8 = 5600 bit", "5600 bit / 4 Mbit/s = 1,4 ms"] },
      tb: tab("Calcolo", [["Ultima PDU", "100 + 600 = 700 byte"], ["In bit", "5600"], ["L/C a 4 Mbit/s", "1,4 ms", true]]),
      text: "Si uniscono i due conti. 2200 byte di dati, PDU da 900 con PCI da 100: ogni PDU porta 800 byte. Due piene (1600), restano 600: l'ultima è 100 + 600 = **700 byte**.|Tempo di trasmissione = L / C = 700 · 8 = 5600 bit diviso 4 Mbit/s = **1,4 ms**.|Attenzione alle unità: byte × 8 = bit, e Mbit/s = milioni di bit al secondo." }
  ];
  return { id: "saf", title: "Store-and-forward e ritardi", tag: "T1 · ritardi", sub: "Ritardo di trasmissione L/C, store nei commutatori, più nodi, canali a velocità diverse, pipeline con pacchetti piccoli, pacchettizzazione e conti sulla segmentazione.",
    nodes, links, steps, lanes: ["S", "N1", "N2", "D"], topo: true, panel: st => safPanel(st.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
