import type { PanelData, SceneDef, Step, StepIn, StepTable } from "./types";
import { esc } from "../dom";

/* ===== Scena 26 · Finestre: efficienza, velocità e PDU errate (fase 4, blocco 21) ===== */
export function winperfPanel(pn: PanelData | undefined) {
  if (!pn) return "";
  const T = (x: number, y: number, t: unknown, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${esc(t)}</text>`;
  const HL = "#f7d154", OK = "#4fe0a8", KO = "#ff6b81", BL = "#62a8ff", PU = "#c792ea", MU = "var(--st-mut)", IN = "var(--st-ink)";
  let s = "";
  const row = (y: number, lab: string, tx: number, tp: number, W: number, X0: number, cycles: number) => { const RTT = tx + 2 * tp; let t = 0, x = X0;
    s += T(8, y + 13, lab, `fill:${IN};font-size:9.5px;font-weight:700`);
    for (let c = 0; c < cycles; c++) { for (let k = 0; k < W; k++) s += `<rect x="${X0 + t + k * tx}" y="${y}" width="${tx - 1.5}" height="18" rx="2" fill="${BL}" fill-opacity=".6"/>`;
      const busy = W * tx; if (busy < RTT) s += `<rect x="${X0 + t + busy}" y="${y}" width="${RTT - busy - 1}" height="18" rx="2" fill="${KO}" fill-opacity=".14" stroke="${KO}" stroke-opacity=".5" stroke-dasharray="3 2"/>` + (c === 0 ? T(X0 + t + busy + (RTT - busy) / 2, y + 13, "fermo", `fill:${KO};font-size:8.5px`, "middle") : "");
      t += Math.max(busy, RTT); }
    return Math.min(1, W * tx / RTT); };
  if (pn.cyc) {
    s += T(8, 104, "Wt = 4 PDU, stesso ritardo di propagazione", `fill:${HL};font-weight:700;font-size:11px`);
    const e1 = row(120, "lenta", 22, 33, 4, 74, 3);
    s += T(74, 152, `4·tx ≥ tx + 2tp: mai fermo (η = ${Math.round(e1 * 100)}%)`, `fill:${OK};font-size:8.5px`);
    if (pn.cyc === 2) { const e2 = row(166, "veloce ×2", 11, 33, 4, 74, 3);
      s += T(74, 198, `tx dimezzato: si ferma ad aspettare l'ACK (η = ${Math.round(e2 * 100)}%)`, `fill:${KO};font-size:8.5px`);
      const e3 = row(212, "veloce, Wt=8", 11, 33, 8, 74, 2); s += T(74, 244, `finestra raddoppiata: di nuovo η = ${Math.round(e3 * 100)}%`, `fill:${OK};font-size:8.5px`); }
    else s += T(74, 188, "η = Wt·tx / (tx + 2tp), al massimo 1", `fill:${IN};font-size:10px;font-weight:700`) + T(74, 206, "tx = L / C: tempo per trasmettere una PDU", `fill:${MU};font-size:9px`) + T(74, 220, "tp: ritardo di propagazione in un verso", `fill:${MU};font-size:9px`);
  }
  if (pn.thr) {
    s += T(8, 104, "Throughput al crescere della velocità C (Wt e RTT fissi)", `fill:${HL};font-weight:700;font-size:11px`);
    const X = (c: number) => 52 + c * 270, Y = (v: number) => 236 - v * 110;
    s += `<line x1="52" y1="236" x2="330" y2="236" stroke="#7d8fb8"/><line x1="52" y1="236" x2="52" y2="118" stroke="#7d8fb8"/>` + T(330, 250, "velocità C →", `fill:${MU};font-size:9px`, "end") + T(48, 122, "bit/s", `fill:${MU};font-size:9px`, "end");
    const knee = .38;
    s += `<path d="M${X(0)},${Y(0)} L${X(knee)},${Y(.8)} L${X(1)},${Y(.8)}" fill="none" stroke="${OK}" stroke-width="2.4"/>`;
    s += `<rect x="${X(knee)}" y="122" width="${X(1) - X(knee)}" height="114" fill="${KO}" fill-opacity=".07"/>` + T(X(.69), 196, "finestra troppo piccola:", `fill:${KO};font-size:9px;font-weight:700`, "middle") + T(X(.69), 208, "più C non serve", `fill:${KO};font-size:9px;font-weight:700`, "middle");
    s += T(X(1), Y(.8) - 6, "Wt·L / RTT", `fill:${OK};font-size:9.5px;font-weight:700`, "end") + T(X(.2), Y(.42) - 8, "≈ C", `fill:${OK};font-size:9.5px`, "end");
  }
  if (pn.err) {
    s += T(8, 104, pn.err === 1 ? "Go-Back-N: la PDU 2 arriva con errori" : "Selective Repeat: la PDU 2 arriva con errori", `fill:${HL};font-weight:700;font-size:11px`);
    const XT = 60, XR = 240;
    s += `<line x1="${XT}" y1="116" x2="${XT}" y2="262" stroke="#7d8fb8"/><line x1="${XR}" y1="116" x2="${XR}" y2="262" stroke="#7d8fb8"/>` + T(XT, 114, "Tx", `fill:${MU};font-size:9px`, "middle") + T(XR, 114, "Rx", `fill:${MU};font-size:9px`, "middle");
    const ar = (y1: number, y2: number, c: string, back?: number|undefined) => { const x1 = back ? XR : XT, x2 = back ? XT : XR, a = Math.atan2(y2 - y1, x2 - x1), h = 6; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="1.6"/><polygon points="${x2},${y2} ${x2 - h * Math.cos(a - .4)},${y2 - h * Math.sin(a - .4)} ${x2 - h * Math.cos(a + .4)},${y2 - h * Math.sin(a + .4)}" fill="${c}"/>`; };
    [[0, 122], [1, 140], [2, 158], [3, 176]].forEach(([n, y]) => { s += ar(y, y + 30, n === 2 ? KO : BL) + T(XT - 6, y + 3, "D" + n, `fill:${n === 2 ? KO : BL};font-size:9px;font-weight:700`, "end"); });
    s += ar(152, 168, OK, 1) + T(XR + 6, 155, "ACK D0", `fill:${OK};font-size:8.5px`) + ar(170, 186, OK, 1) + T(XR + 6, 173, "ACK D1", `fill:${OK};font-size:8.5px`);
    s += `<circle cx="${XR}" cy="188" r="6" fill="${KO}"/>` + T(XR + 10, 192, "CRC errato", `fill:${KO};font-size:9px;font-weight:700`) + T(XR + 10, 204, "scarta, nessun ACK", `fill:${KO};font-size:8.5px`);
    if (pn.err === 1) s += T(XR - 6, 238, "D3 fuori sequenza → scartata, ACK ancora per D1", `fill:${MU};font-size:8.5px`, "end") + ar(208, 224, OK, 1);
    else s += T(XR - 6, 238, "D3 in finestra → tenuta in memoria, ACK D3", `fill:${MU};font-size:8.5px`, "end") + ar(208, 224, OK, 1);
    s += T(XT + 6, 256, "il timeout (o gli ACK) faranno ritrasmettere D2", `fill:${HL};font-size:9px`);
  }
  const n = (pn.lines || []).length, y0 = 300 - n * 15;
  (pn.lines || []).forEach((l: unknown, k: number) => s += T(10, y0 + k * 15, l, k === n - 1 ? "fill:#4fe0a8;font-weight:700" : "fill:var(--st-ink)"));
  return s;
}
export const winperf: SceneDef = (() => {
  const nodes = [{ id: "T", name: "Trasmettitore", short: "Tx", sub: "finestra Wt", x: 56, y: 46, icon: "pc" }, { id: "R", name: "Ricevitore", short: "Rx", sub: "", x: 304, y: 46, icon: "pc" }];
  const links = [{ id: "T-R", a: "T", b: "R" }];
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const st = (o: StepIn): Step => Object.assign({ at: "T", pkt: [], sx: "Qui conta il tempo, non i campi della trama." }, o);
  const steps: Step[] = [
    st({ sl: "il ciclo della finestra", title: "Quando una finestra tiene il canale sempre pieno", pn: { cyc: 1, lines: ["Il primo ACK arriva dopo tx + 2tp", "Se la finestra dura almeno tanto, il canale non si ferma mai"] },
      tb: tab("Efficienza di un protocollo a finestra", [["tx", "tempo per trasmettere una PDU = L / C"], ["Primo ACK", "arriva dopo circa tx + 2tp (andata e ritorno)"], ["Efficienza", "η = Wt·tx / (tx + 2tp), al massimo 1"], ["Canale sempre pieno", "Wt ≥ 1 + 2tp/tx"]]),
      text: "Il trasmettitore può spedire **Wt** PDU senza aspettare riscontri. La prima PDU impiega **tx** a partire e **tp** ad arrivare, l'ACK altri **tp** a tornare: il primo riscontro arriva dopo circa **tx + 2tp**.|Se nel frattempo la finestra non si è esaurita, cioè se **Wt·tx ≥ tx + 2tp**, il trasmettitore **non si ferma mai** e l'efficienza è 1. Altrimenti resta **fermo** in attesa degli ACK." }),
    st({ sl: "più velocità, più finestra", title: "Se la velocità aumenta, serve una finestra più grande", pn: { cyc: 2, lines: ["C più alto → tx più piccolo → la finestra finisce prima", "Per restare pieni bisogna aumentare Wt"] },
      tb: tab("Quando conviene aumentare Wt", [["Aumenta la velocità C (stessa L, stessi ritardi)", "sì: tx cala, 2tp/tx cresce, serve Wt più grande", true], ["Diminuisce la velocità", "no: tx cresce, basta una finestra più piccola"], ["Diminuisce la distanza (ritardi)", "no: 2tp cala, basta meno"], ["Aumentano gli errori", "no: con Go-Back-N si ritrasmetterebbe di più"]]),
      text: "Raddoppiando la **velocità di trasmissione**, a parità di lunghezza delle PDU e di ritardi, **tx si dimezza** ma l'ACK arriva sempre dopo lo stesso **2tp**. La finestra di 4 PDU si esaurisce prima e il trasmettitore resta **fermo**.|Per tornare al canale sempre pieno bisogna **aumentare la finestra**: Wt ≥ 1 + 2tp/tx, e tx è diventato più piccolo.|Con meno velocità o meno distanza basta una finestra **più piccola**. Con più errori, in Go-Back-N, una finestra grande fa solo **ritrasmettere di più**." }),
    st({ sl: "finestra troppo piccola", title: "Finestra già troppo piccola: la velocità non aiuta più", pn: { thr: 1, lines: ["In un RTT passano al massimo Wt PDU, qualunque sia C", "Throughput = Wt·L / RTT: aumentare C non lo cambia"] },
      tb: tab("Wt·tx < RTT (finestra che si esaurisce)", [["Cosa limita", "la finestra, non il canale"], ["Throughput", "Wt·L / RTT"], ["Aumentare C", "non riesce ad aumentare l'informazione trasferita", true], ["Per migliorare", "aumentare Wt"]]),
      text: "Se il tempo fra l'inizio di una PDU e la fine del suo riscontro è **costante** e già **maggiore** del tempo per trasmettere la finestra, il trasmettitore manda Wt PDU e poi **aspetta**.|In ogni ciclo passano comunque **Wt PDU**, quindi il throughput vale **Wt·L / RTT**. Se si aumenta la **velocità**, le PDU partono più in fretta ma poi si aspetta di più: l'informazione trasferita nell'unità di tempo **non aumenta**. Non diminuisce nemmeno: semplicemente resta uguale.|Il collo di bottiglia è la **finestra**, ed è quella che va allargata." }),
    st({ at: "R", sl: "PDU errata in GBN", title: "PDU con errori: scartata in silenzio", pn: { err: 1, lines: ["Con i bit di controllo errati la PDU non è affidabile", "Si scarta e non si manda nessun ACK"] },
      tb: tab("PDU ricevuta con errori", [["Cosa fa il ricevitore", "la scarta e non invia nessun ACK", true], ["Perché", "anche il numero di sequenza potrebbe essere sbagliato"], ["Fuori sequenza e con errori", "stessa cosa: scarta, nessun ACK", true], ["Chi recupera", "il trasmettitore, con timeout o ACK successivi"]]),
      text: "La PDU **D2** arriva con i **bit di controllo errati** (CRC o parità). Il ricevitore non può fidarsi di **nessun campo**, nemmeno del **numero di sequenza**: potrebbe essere proprio quello rovinato.|Quindi la **scarta** e **non invia alcun ACK**: è come se non fosse mai arrivata. Non manda un ACK col numero letto nella PDU, perché quel numero non è affidabile, e non la mette in memoria.|Vale anche se la PDU era **fuori sequenza**: con gli errori la regola è sempre la stessa. Poi **D3**, corretta ma fuori sequenza, in Go-Back-N viene scartata e si ripete l'ACK dell'ultima in ordine. Sarà il **timeout** a far ritrasmettere." }),
    st({ at: "R", sl: "PDU errata in SR", title: "Selective Repeat: anche dentro la finestra, scartata", pn: { err: 2, lines: ["Numero in finestra ma bit errati: scartata, nessun ACK", "Le PDU corrette che seguono restano in memoria"] },
      tb: tab("Selective Repeat", [["PDU in finestra con errori", "scartata, nessun ACK", true], ["PDU successive corrette", "tenute in memoria, ognuna col suo ACK"], ["Ritrasmissione", "solo D2, allo scadere del suo timeout"]]),
      text: "Anche con **Selective Repeat** una PDU con i bit errati viene **ignorata del tutto**: il numero di sequenza sembra dentro la finestra, ma è letto da una PDU rovinata e non conta. **Nessun ACK**.|La differenza con Go-Back-N sta nelle PDU **corrette** che arrivano dopo: in Selective Repeat **D3** viene tenuta in memoria e riscontrata. Alla fine si ritrasmette **solo D2**." }),
    st({ sl: "riepilogo", title: "Riepilogo: finestre ed errori", pn: { cyc: 2, lines: ["Più velocità → serve più finestra · finestra piccola → C inutile", "PDU con errori: scartata, nessun ACK"] },
      tb: tab("Da ricordare", [["Efficienza", "η = Wt·tx / (tx + 2tp)"], ["Più velocità", "conviene aumentare la finestra", true], ["Finestra già insufficiente", "aumentare la velocità non aumenta il throughput", true], ["PDU con errori", "scartata senza ACK, in GBN e in SR", true]]),
      text: "L'efficienza dipende da **Wt·tx** confrontato con **tx + 2tp**. Se cresce la velocità, tx cala e serve una **finestra più grande**. Se la finestra è già troppo piccola, aumentare la velocità **non** fa passare più dati.|Una PDU con **errori** si scarta **senza ACK**, che sia in sequenza o no, in Go-Back-N come in Selective Repeat." })
  ];
  return { id: "winperf", title: "Finestre: efficienza, velocità e PDU errate", tag: "T4 · protocolli a finestra", sub: "Quando la finestra tiene il canale pieno, perché più velocità chiede più finestra, throughput limitato dalla finestra, PDU con errori.",
    nodes, links, steps, lanes: ["T", "R"], topo: true, panel: s2 => winperfPanel(s2.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
