import type { PanelData, SceneDef, Step, StepTable, Header, Frame } from "./types";
import { esc } from "../dom";

export function fragPanel(pn: PanelData | undefined) {
  if (!pn) return "";
  const T = (x: number, y: number, t: unknown, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${esc(t)}</text>`;
  const H = "fill:#f7d154;font-weight:700;font-size:11px", C = ["#62a8ff", "#ffb454", "#4fe0a8"], IPc = "var(--c3)";
  let s = T(80, 96, "MTU 1500", "fill:var(--st-mut);font-size:9px", "middle") + T(180, 96, "MTU 620", "fill:#ff8fb1;font-size:9px;font-weight:700", "middle") + T(280, 96, "MTU 1500", "fill:var(--st-mut);font-size:9px", "middle");
  const X0 = 88, K = 245 / 1500, bar = (x: number, y: number, w: number, h: number, col: string, op: number, lab: string) => `<rect x="${x}" y="${y}" width="${Math.max(w, 2)}" height="${h}" rx="3" fill="${col}" fill-opacity="${op}"/>` + (lab ? T(x + w / 2, y + h / 2 + 3.5, lab, "fill:var(--st-ink);font-size:9px;font-weight:700", "middle") : "");
  const hdr = (x: number, y: number, h: number) => bar(x, y, 20 * K + 6, h, IPc, .95, "");
  if (pn.k === "osi") {
    s = T(8, 112, "Segmentazione nel modello OSI", H);
    s += T(8, 132, "(N)-SDU arrivata dall'alto", "fill:var(--st-mut);font-size:9px") + bar(40, 138, 280, 18, "#62a8ff", .55, "una (N)-SDU");
    s += `<path d="M180 160v12" stroke="var(--st-ink)"/>` + T(186, 170, "spezzata", "fill:var(--st-mut);font-size:9px");
    [0, 1, 2].forEach(k => { const x = 40 + k * 96; s += bar(x, 178, 18, 18, IPc, .95, "") + T(x + 9, 191, "PCI", "fill:#0d1424;font-size:7px;font-weight:700", "middle") + bar(x + 20, 178, 70, 18, "#62a8ff", .55, "pezzo " + (k + 1)) + T(x + 45, 210, "(N)-PDU", "fill:#4fe0a8;font-size:9px;font-weight:700", "middle"); });
    s += T(180, 232, "una (N)-SDU → più (N)-PDU", "fill:var(--st-ink);font-size:9.5px", "middle");
  }
  if (pn.k === "big") {
    s += T(8, 124, "Datagram: 20 B intestazione + 1480 B dati", H);
    s += hdr(X0, 146, 26) + bar(X0 + 20 * K + 8, 146, 1480 * K - 2, 26, "#62a8ff", .6, "dati 1480 byte");
    const xm = X0 + 620 * K; s += `<line x1="${xm}" y1="138" x2="${xm}" y2="${pn.cut ? 196 : 180}" stroke="#ff8fb1" stroke-width="2" stroke-dasharray="4 3"/>` + T(xm + 4, pn.cut ? 196 : 190, pn.cut ? "max su R1–R2" : "620 B", "fill:#ff8fb1;font-size:9px");
    s += T(180, 222, "1500 byte: passa su Ethernet (MTU 1500)", "fill:var(--st-ink);font-size:9.5px", "middle");
  }
  if (pn.k === "frag" || pn.k === "reasm") {
    const F: [number, number, number][] = [[0, 600, 1], [600, 600, 1], [1200, 280, 0]];
    s += T(8, 124, pn.k === "frag" ? "3 frammenti, ognuno con la sua intestazione IP" : "B rimette i pezzi in ordine con l'offset", H);
    if (pn.k === "frag") F.forEach(([o, l, mf], k) => { const y = 142 + k * 30, x = X0 + 20 * K + 8 + o * K;
      s += hdr(x - 20 * K - 8, y, 20) + bar(x, y, l * K - 2, 20, C[k], .65, l + " B") + T(8, y + 14, `off ${o / 8} · MF ${mf}`, `fill:${C[k]};font-size:9px;font-weight:700`); });
    else { const ord = pn.ord || [2, 0, 1];
      ord.forEach((k: number, j: number) => { const [o, l] = F[k]; s += T(8, 152 + j * 16, `arriva ${j + 1}° → off ${o / 8}`, `fill:${C[k]};font-size:9px`); });
      s += hdr(X0, 206, 22); F.forEach(([o, l], k) => s += bar(X0 + 20 * K + 8 + o * K, 206, l * K - 2, 22, C[k], .65, l + " B"));
      s += T(180, 244, "datagram originale: 1480 B di dati, ID 4711", "fill:var(--st-ink);font-size:9.5px", "middle"); }
  }
  const n = (pn.lines || []).length, y0 = 300 - n * 15;
  (pn.lines || []).forEach((l: unknown, k: number) => s += T(10, y0 + k * 15, l, k === n - 1 ? "fill:#4fe0a8;font-weight:700" : "fill:var(--st-ink)"));
  return s;
}
export const frag: SceneDef = (() => {
  const nodes = [{ id: "A", name: "A", sub: "", x: 30, y: 46, icon: "pc" }, { id: "R1", name: "R1", sub: "", x: 130, y: 46, icon: "router" }, { id: "R2", name: "R2", sub: "", x: 230, y: 46, icon: "router" }, { id: "B", name: "B", sub: "", x: 330, y: 46, icon: "server" }];
  const links = [["A", "R1"], ["R1", "R2"], ["R2", "B"]].map(([a, b]) => ({ id: a + "-" + b, a, b, name: a + "–" + b }));
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const ip = (nm: string, len: string|number, mf: number, off: number, df?: undefined): Header => ({ k: "IP", L: 3, b: 20, name: nm, sum: `ID 4711 · MF ${mf} · offset ${off} · ${len} byte`, f: [["id", "Identification", "4711 (uguale in tutti i frammenti)"], ["df", "Flag DF (Don't Fragment)", df ? "1" : "0"], ["mf", "Flag MF (More Fragments)", String(mf)], ["off", "Fragment offset", `${off} (× 8 = byte ${off * 8})`], ["len", "Total length", len + " byte"], ["ttl", "TTL", "64"], ["src", "IP sorgente", "10.0.0.5"], ["dst", "IP destinazione", "192.168.7.20"]] });
  const dat = (l: string|number, b: number, what: string): Header => ({ k: "Dati", L: 4, b, name: "Dati trasportati", sum: l + " byte " + what, f: [["l", "Lunghezza", l + " byte"], ["c", "Contenuto", what]] });
  const FR = (from: string, to: string, t: string, info: string): Frame => ({ from, to, c: "data", t, src: "10.0.0.5", dst: "192.168.7.20", proto: "IPv4", info });
  const steps: Step[] = [
    { at: "A", sl: "segmentazione", title: "Segmentare: una SDU, tante PDU", pkt: [{ k: "PCI", L: 3, b: 10, name: "(N)-PCI", sum: "intestazione aggiunta dal livello N", f: [["c", "Contiene", "le informazioni per rimettere insieme i pezzi"]] }, { k: "SDU", L: 4, b: 40, name: "Pezzo della (N)-SDU", sum: "una parte dei dati ricevuti dall'alto", f: [["c", "Da dove viene", "la (N)-SDU consegnata dal livello N+1"]] }], br: [[0, 0, "(N)-PCI"], [1, 1, "pezzo di SDU"]], sx: "", pn: { k: "osi", lines: ["Al livello N+1: (N+1)-SDU → più (N+1)-PDU", "Segmentare = una SDU → più PDU dello stesso livello"] },
      tb: tab("Segmentazione e riassemblaggio (OSI)", [["Segmentazione", "una (N)-SDU → più (N)-PDU", true], ["Ogni pezzo", "ha la sua (N)-PCI"], ["Riassemblaggio", "l'entità pari rimette insieme la (N)-SDU"], ["Altro caso nei lucidi", "una (N)-PDU → più (N−1)-SDU (la spezza il livello sotto)"], ["Non è segmentazione", "unire più SDU in una PDU (è concatenazione)"]]),
      text: "Un'entità di livello N riceve dall'alto una **(N)-SDU** troppo grande. La **segmenta**: la spezza in più pezzi e a ciascuno aggiunge la sua **(N)-PCI**. Risultato: **più (N)-PDU da una sola (N)-SDU**. L'entità pari, dall'altra parte, fa il **riassemblaggio**.|Vale per ogni livello: con N+1 al posto di N diventa **più (N+1)-PDU da una (N+1)-SDU**.|Nei lucidi c'è anche il caso visto dal basso: una (N)-PDU passata giù può diventare **più (N−1)-SDU**. Mettere insieme più SDU in una PDU invece è il contrario, la **concatenazione**.|Il caso concreto più famoso è la **frammentazione di IP**: vediamola." },
    { at: "A", sl: "datagram 1500", title: "A spedisce un datagram da 1500 byte", pkt: [ip("IPv4, datagram intero", 1500, 0, 0), dat(1480, 60, "(segmento TCP)")], br: [[0, 0, "3-PCI"], [1, 1, "3-SDU"]],
      moves: [{ p: ["A", "R1"], c: "data" }], fr: FR("A", "R1", "0,000", "Datagram intero, 1500 byte, ID 4711"), pn: { k: "big", lines: ["Su Ethernet la MTU è 1500 byte", "Il datagram ci sta tutto: nessun frammento"] },
      tb: tab("Campi IP per la frammentazione", [["Identification", "numero del datagram: i frammenti lo copiano", true], ["DF", "1 = non frammentare"], ["MF", "1 = arrivano altri frammenti dopo questo"], ["Fragment offset", "posizione dei dati, in blocchi da 8 byte"], ["Total length", "lunghezza di questo pacchetto"]]),
      text: "A manda a B un datagram IP da **1500 byte**: 20 di intestazione e 1480 di dati. La **MTU** (Maximum Transfer Unit) è il pacchetto più grande che un link può portare: Ethernet ha MTU 1500, quindi ci sta.|Nell'intestazione IP quattro campi servono alla frammentazione: **Identification**, i flag **DF** e **MF**, il **Fragment offset**. Per ora MF = 0 e offset = 0: è un datagram intero." },
    { at: "R1", sl: "non passa", title: "R1: il link successivo ha MTU 620", pkt: [ip("IPv4, datagram intero", 1500, 0, 0), dat(1480, 60, "(segmento TCP)")], pn: { k: "big", cut: 1, lines: ["Con DF = 1: scarto e avviso ICMP ad A", "1500 > 620 e DF = 0: R1 frammenta"] },
      tb: tab("Decisione di R1", [["Uscita", "link R1–R2, MTU 620"], ["Datagram", "1500 byte: troppo grande"], ["DF = 0", "frammenta", true], ["DF = 1", "scarta e manda ICMP \"fragmentation needed\" ad A"]]),
      text: "R1 sceglie l'uscita verso R2, ma quel link ha **MTU 620**: il datagram da 1500 byte non ci passa.|Se il flag **DF** fosse 1, R1 lo **scarterebbe** e avviserebbe A con un messaggio **ICMP**. Qui DF = 0, quindi R1 lo **frammenta**: in IPv4 sono proprio i **router** a frammentare, lungo il percorso." },
    { at: "R1", sl: "frammenta", title: "R1 crea 3 frammenti: più 3-PDU da una 3-SDU", pkt: [ip("IPv4, frammento 1", 620, 1, 0), dat(600, 24, "byte 0–599 dei dati")], add: ["IP"], br: [[0, 0, "nuova 3-PCI"], [1, 1, "pezzo della 3-SDU"]], pn: { k: "frag", lines: ["Ogni frammento è un pacchetto IP completo", "Una 3-SDU (i 1480 byte) → più 3-PDU"] },
      tb: tab("I frammenti", [["Frammento 1", "600 byte di dati · offset 0 · MF 1"], ["Frammento 2", "600 byte · offset 75 (byte 600) · MF 1"], ["Frammento 3", "280 byte · offset 150 (byte 1200) · MF 0"], ["Uguale in tutti", "Identification 4711, sorgente, destinazione"], ["Livello OSI", "più 3-PDU da una 3-SDU", true]]),
      text: "Ogni frammento può portare al massimo 620 − 20 = **600 byte di dati** (multiplo di 8, come vuole l'offset). I 1480 byte diventano **600 + 600 + 280**.|Ogni pezzo riceve una **intestazione IP sua**: stesso **Identification**, l'**offset** che dice dove va il pezzo (in blocchi da 8 byte: 0, 75, 150) e **MF = 1** su tutti tranne l'ultimo.|In termini OSI: IP prende i dati che deve trasportare, la **3-SDU**, e ne fa **più 3-PDU**, ognuna con la sua 3-PCI. Non è il livello 2 a farlo: la PDU di livello 2 non c'entra.", sx: "" },
    { at: "R2", sl: "R2 inoltra", title: "R2 inoltra i frammenti senza riassemblarli", pkt: [ip("IPv4, frammento 3", 300, 0, 150), dat(280, 14, "byte 1200–1479 dei dati")], moves: [{ p: ["R1", "R2", "B"], c: "data" }],
      fr: FR("R1", "B", "0,002", "3 frammenti: offset 0, 75, 150"), pn: { k: "frag", lines: ["Ogni frammento viaggia da solo", "I router frammentano ma non riassemblano"] },
      tb: tab("Cosa fa R2", [["Frammenti", "li inoltra come datagram normali"], ["Riassemblaggio", "no: lo fa solo la destinazione finale", true], ["Perché", "i frammenti possono prendere strade diverse e non passare tutti da R2"], ["Bit per far riassemblare un router", "non esiste"]]),
      text: "R2 riceve i frammenti e li **inoltra uno per uno**, come pacchetti IP qualunque. Anche se il link verso B avrebbe di nuovo MTU 1500, **non li rimette insieme**.|Il motivo: ogni frammento è un datagram indipendente e può prendere **strade diverse**; un router intermedio potrebbe non vederli mai tutti. E riassemblare costerebbe memoria e tempo a ogni nodo.|Quindi: i **router frammentano**, ma **non riassemblano**. Non c'è nessun bit nell'header che chieda il contrario." },
    { at: "B", sl: "riassemblaggio", title: "B riassembla con ID, offset e MF", pkt: [ip("IPv4, datagram ricostruito", 1500, 0, 0), dat(1480, 60, "consegnati a TCP")], pn: { k: "reasm", ord: [2, 0, 1], lines: ["Ne manca uno? Al timer B scarta tutto", "Riassemblaggio: solo la destinazione finale"] },
      tb: tab("Riassemblaggio in B", [["Chi è dello stesso datagram", "stessa Identification (e sorgente)"], ["Dove va ogni pezzo", "offset × 8"], ["Quando è finito", "c'è il frammento con MF = 0 e non mancano buchi", true], ["Se ne manca uno", "allo scadere del timer scarta tutto: ritrasmette TCP"]]),
      text: "Solo **B, la destinazione finale**, rimette insieme il datagram. Raggruppa i frammenti con lo stesso **Identification**, mette ogni pezzo al byte **offset × 8**, e sa di avere finito quando ha quello con **MF = 0** e nessun buco. I frammenti possono arrivare **in qualunque ordine**.|Se un frammento si perde, B aspetta fino a un **timer** e poi butta via tutto: IP non ritrasmette, ci penserà TCP rispedendo l'intero segmento." },
    { at: "B", sl: "riepilogo", title: "Riepilogo: chi fa cosa", pkt: [], sx: "Riepilogo: nessun pacchetto nuovo.", pn: { k: "reasm", ord: [0, 1, 2], lines: ["Frammentazione IP = più 3-PDU da una 3-SDU", "Router: frammenta sì, riassembla no"] },
      tb: tab("Da ricordare", [["Segmentazione OSI", "una (N)-SDU → più (N)-PDU"], ["Frammentazione IP", "più 3-PDU da una 3-SDU", true], ["Chi frammenta (IPv4)", "sorgente o router, se il pacchetto supera la MTU"], ["Chi riassembla", "solo la destinazione finale", true], ["Campi usati", "Identification, DF, MF, Fragment offset"]]),
      text: "**Segmentare** è spezzare una SDU in più PDU dello stesso livello, ognuna con la sua PCI. La **frammentazione IP** ne è l'esempio: da una **3-SDU** nascono **più 3-PDU**.|In IPv4 la fanno la sorgente e i **router**, quando il pacchetto supera la **MTU** del link d'uscita (e DF = 0). Il **riassemblaggio** lo fa **solo la destinazione finale**, con Identification, offset e MF." }
  ];
  return { id: "frag", title: "Segmentazione e frammentazione IP", tag: "T2 · T6 · rete", sub: "Segmentazione nel modello OSI; un datagram da 1500 byte attraversa un link con MTU 620: frammenti, offset e MF, chi frammenta e chi riassembla.",
    nodes, links, steps, lanes: ["A", "R1", "R2", "B"], topo: true, panel: s2 => fragPanel(s2.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
