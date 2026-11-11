import type { PanelData, SceneDef, Step, StepIn, StepTable } from "./types";
import { esc } from "../dom";

/* ===== Scena 24 · Segnali: campionamento, quantizzazione, modulazione (fase 4, blocco 19) ===== */
export function sigPanel(pn: PanelData | undefined) {
  if (!pn) return "";
  const T = (x: number, y: number, t: unknown, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${esc(t)}</text>`;
  const HL = "#f7d154", OK = "#4fe0a8", KO = "#ff6b81", BL = "#62a8ff", PU = "#c792ea", MU = "var(--st-mut)", IN = "var(--st-ink)";
  const sig = (t: number) => .55 * Math.sin(2 * Math.PI * t * 1.3) + .3 * Math.sin(2 * Math.PI * t * 2.9 + .6);
  let s = "";
  if (pn.chain) {
    s += T(8, 104, "Da analogico a digitale in quattro passi", `fill:${HL};font-weight:700;font-size:11px`);
    const box = (x: number, w: number, t: string, sub: string, c: string) => `<rect x="${x}" y="122" width="${w}" height="40" rx="6" fill="${c}" fill-opacity=".16" stroke="${c}"/>` + T(x + w / 2, 139, t, `fill:${c};font-weight:700`, "middle") + T(x + w / 2, 153, sub, `fill:${MU};font-size:8.5px`, "middle");
    s += box(8, 76, "Campiona", "nel tempo", BL) + box(96, 82, "Quantizza", "nei valori", KO) + box(190, 70, "Codifica", "in bit", OK) + box(272, 80, "Modula", "su portante", PU);
    [84, 178, 260].forEach(x => s += T(x + 6, 146, "→", `fill:${MU};font-size:12px`, "middle"));
    s += T(46, 186, "reversibile", `fill:${OK};font-size:9px`, "middle") + T(46, 198, "(se fc ≥ 2B)", `fill:${MU};font-size:8.5px`, "middle");
    s += T(137, 186, "NON reversibile", `fill:${KO};font-size:9px;font-weight:700`, "middle") + T(137, 198, "(arrotonda)", `fill:${MU};font-size:8.5px`, "middle");
    s += T(225, 186, "reversibile", `fill:${OK};font-size:9px`, "middle") + T(312, 186, "per la radio", `fill:${PU};font-size:9px`, "middle");
    s += T(8, 230, "Esempio: voce telefonica 8000 campioni/s × 8 bit = 64 kbit/s", `fill:${IN};font-size:9.5px`);
  }
  if (pn.samp || pn.quant) {
    const q = !!pn.quant, X = (t: number) => 40 + t * 290, Y = (v: number) => 176 - v * 56, lv = 8, step = 2 / lv;
    s += T(8, 104, q ? "Quantizzazione: ogni campione va al livello più vicino" : "Campionamento: valori presi a intervalli regolari", `fill:${HL};font-weight:700;font-size:11px`);
    s += `<line x1="40" y1="${Y(0)}" x2="334" y2="${Y(0)}" stroke="#7d8fb8" stroke-opacity=".5"/>`;
    if (q) for (let k = 0; k <= lv; k++) { const v = -1 + k * step; s += `<line x1="40" y1="${Y(v)}" x2="334" y2="${Y(v)}" stroke="${KO}" stroke-opacity=".18" stroke-dasharray="2 3"/>`; }
    let d = ""; for (let i = 0; i <= 120; i++) { const t = i / 120; d += (i ? "L" : "M") + X(t).toFixed(1) + "," + Y(sig(t)).toFixed(1); }
    s += `<path d="${d}" fill="none" stroke="${BL}" stroke-width="${q ? 1.4 : 2.2}" stroke-opacity="${q ? .55 : 1}"/>`;
    for (let i = 0; i <= 16; i++) { const t = i / 16, v = sig(t), vq = Math.round((v + 1) / step) * step - 1;
      s += `<line x1="${X(t)}" y1="${Y(0)}" x2="${X(t)}" y2="${Y(v)}" stroke="${BL}" stroke-opacity=".5"/><circle cx="${X(t)}" cy="${Y(v)}" r="3" fill="${BL}"/>`;
      if (q) s += `<line x1="${X(t)}" y1="${Y(v)}" x2="${X(t)}" y2="${Y(vq)}" stroke="${KO}" stroke-width="2"/><rect x="${X(t) - 3.5}" y="${Y(vq) - 3.5}" width="7" height="7" fill="${KO}"/>`; }
    s += q ? T(40, 252, "■ valore quantizzato · │ errore di quantizzazione (perso per sempre)", `fill:${KO};font-size:9px`) : T(40, 252, "● campioni: con fc ≥ 2B la curva si ricostruisce esatta", `fill:${BL};font-size:9px`);
  }
  if (pn.spec) {
    s += T(8, 104, "Banda base o banda passante?", `fill:${HL};font-weight:700;font-size:11px`);
    const X = (f: number) => 40 + f * 290, y = 212;
    s += `<line x1="36" y1="${y}" x2="340" y2="${y}" stroke="#7d8fb8"/>` + T(340, y + 14, "frequenza →", `fill:${MU};font-size:9px`, "end") + T(X(0), y + 14, "0", `fill:${MU};font-size:9px`, "middle");
    let d = `M${X(0)},${y}`; for (let i = 0; i <= 40; i++) { const f = i / 40 * .26; d += `L${X(f)},${y - 62 * Math.exp(-(((f - .07) / .09) ** 2))}`; } d += `L${X(.26)},${y}Z`;
    s += `<path d="${d}" fill="${KO}" fill-opacity=".35" stroke="${KO}"/>` + T(X(.1), y - 72, "codifica di linea", `fill:${KO};font-weight:700;font-size:9.5px`, "middle") + T(X(.1), y - 61, "(Manchester, nBmB…)", `fill:${MU};font-size:8.5px`, "middle");
    s += `<rect x="${X(.62)}" y="${y - 70}" width="${X(.84) - X(.62)}" height="70" rx="4" fill="${OK}" fill-opacity=".3" stroke="${OK}"/>` + `<line x1="${X(.73)}" y1="${y - 78}" x2="${X(.73)}" y2="${y + 4}" stroke="${HL}" stroke-dasharray="3 2"/>` + T(X(.73), y - 92, "modulazione (64-QAM…)", `fill:${OK};font-weight:700;font-size:9.5px`, "middle") + T(X(.73), y - 81, "portante fc", `fill:${HL};font-size:8.5px`, "middle");
    s += `<rect x="${X(.55)}" y="${y - 6}" width="${X(.91) - X(.55)}" height="6" fill="${HL}" fill-opacity=".5"/>` + T(X(.73), y + 26, "banda assegnata alla radio", `fill:${HL};font-size:9px`, "middle");
  }
  if (pn.qam) {
    const M = pn.qam, n = Math.sqrt(M), b = Math.log2(M), cx = 112, cy = 182, R = 52, step = 2 * R / (n - 1);
    s += T(8, 104, `${M}-QAM: ${M} simboli = ${b} bit per simbolo`, `fill:${HL};font-weight:700;font-size:11px`);
    s += `<line x1="${cx - R - 12}" y1="${cy}" x2="${cx + R + 12}" y2="${cy}" stroke="#7d8fb8" stroke-opacity=".6"/><line x1="${cx}" y1="${cy - R - 10}" x2="${cx}" y2="${cy + R + 10}" stroke="#7d8fb8" stroke-opacity=".6"/>`;
    const gray = [0, 1, 3, 2];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = cx - R + i * step, y = cy - R + j * step, on = i === 2 && j === 1, lab = gray[i].toString(2).padStart(2, "0") + gray[j].toString(2).padStart(2, "0");
      s += `<circle cx="${x}" cy="${y}" r="${on ? 6 : 4.5}" fill="${on ? HL : OK}"/>` + T(x, y - 8, lab, `fill:${on ? HL : MU};font-size:7.5px;font-weight:${on ? 700 : 400}`, "middle"); }
    s += T(cx, cy + R + 18, "ogni punto = ampiezza e fase", `fill:${MU};font-size:8.5px`, "middle");
    const r = [["M simboli", "b = log₂ M"], ["4-QAM", "2 bit"], ["16-QAM", "4 bit"], ["64-QAM", "6 bit"], ["256-QAM", "8 bit"]];
    r.forEach(([a, c], k) => { const y = 136 + k * 18, on = a === "16-QAM"; s += T(222, y, a, `fill:${k ? (on ? HL : IN) : MU};font-weight:${on ? 700 : 400}`) + T(338, y, c, `fill:${k ? (on ? HL : IN) : MU};font-weight:${on ? 700 : 400}`, "end"); });
    s += T(222, 234, "Rb = b × Rs", `fill:${OK};font-weight:700`);
  }
  const n = (pn.lines || []).length, y0 = 300 - n * 15;
  (pn.lines || []).forEach((l: unknown, k: number) => s += T(10, y0 + k * 15, l, k === n - 1 ? "fill:#4fe0a8;font-weight:700" : "fill:var(--st-ink)"));
  return s;
}
export const sig: SceneDef = (() => {
  const nodes = [{ id: "S", name: "Sorgente", short: "Src", sub: "microfono", x: 44, y: 46, icon: "pc" }, { id: "T", name: "Trasmettitore", short: "Tx", sub: "ADC + modulatore", x: 180, y: 46, icon: "router" }, { id: "R", name: "Ricevitore", short: "Rx", sub: "via radio", x: 316, y: 46, icon: "pc" }];
  const links = [{ id: "S-T", a: "S", b: "T" }, { id: "T-R", a: "T", b: "R" }];
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const st = (o: StepIn): Step => Object.assign({ at: "T", pkt: [], sx: "Qui si guarda il segnale, non le trame." }, o);
  const steps: Step[] = [
    st({ sl: "la catena", title: "Da un segnale analogico a bit trasmessi via radio", pn: { chain: 1, lines: ["Campiona, quantizza, codifica in bit, modula", "Solo la quantizzazione perde informazione"] },
      tb: tab("La catena", [["Campionamento", "prende il valore del segnale a istanti regolari"], ["Quantizzazione", "arrotonda ogni valore a uno fra pochi livelli"], ["Codifica", "scrive il livello in bit"], ["Modulazione", "porta i bit su una portante, nella banda giusta"]]),
      text: "Per mandare la **voce** su una rete numerica e poi via **radio** servono quattro passi. Si **campiona** il segnale nel tempo, si **quantizza** ogni campione a un numero finito di livelli, si **codificano** i livelli in **bit**, e infine si **modula** una portante per trasmetterli nella banda assegnata.|Per esempio la voce telefonica: 8000 campioni al secondo, 8 bit per campione, quindi **64 kbit/s**." }),
    st({ at: "S", sl: "campionamento", title: "Campionamento: si può tornare indietro", pn: { samp: 1, lines: ["Con frequenza di campionamento almeno doppia della banda", "il segnale si ricostruisce esatto: campionare è reversibile"] },
      tb: tab("Campionamento", [["Cosa fa", "prende i valori a intervalli regolari"], ["Condizione (Nyquist)", "frequenza di campionamento ≥ 2 × banda del segnale"], ["Se rispettata", "ricostruzione perfetta: nessuna perdita", true], ["Se violata", "aliasing: lì si perde informazione"]]),
      text: "Il **campionamento** prende il valore del segnale a **istanti regolari**. Sembra di buttare via tutto quello che sta in mezzo, ma non è così.|Il **teorema del campionamento** (Nyquist) dice che se la **frequenza di campionamento** è almeno il **doppio della banda** del segnale, dai campioni si **ricostruisce esattamente** la curva. Quindi, fatto bene, il campionamento è **reversibile**." }),
    st({ sl: "quantizzazione", title: "Quantizzazione: l'errore non si recupera più", pn: { quant: 1, lines: ["Ogni campione è arrotondato al livello più vicino", "L'errore di arrotondamento è perso: non invertibile"] },
      tb: tab("Quale passo perde informazione?", [["Campionamento (fc ≥ 2B)", "no: reversibile"], ["Quantizzazione", "sì: errore (rumore) di quantizzazione non invertibile", true], ["Più livelli (più bit)", "errore più piccolo, ma mai zero"], ["«Sempre reversibile»", "falso"]]),
      text: "La **quantizzazione** arrotonda ogni campione al **livello più vicino** fra un numero finito (con 8 bit, 256 livelli). La differenza fra il valore vero e quello arrotondato è l'**errore di quantizzazione**.|Dopo l'arrotondamento il valore vero **non si sa più**: valori diversi finiscono sullo stesso livello. Per questo la quantizzazione introduce un disturbo **non invertibile**. Con più bit l'errore diventa più piccolo, ma non sparisce." }),
    st({ at: "R", sl: "perché modulare", title: "Via radio non basta una codifica di linea", pn: { spec: 1, lines: ["La codifica di linea occupa frequenze vicine allo zero", "La modulazione sposta i bit nella banda assegnata"] },
      tb: tab("Sul canale radio", [["Codifica di linea (Manchester, nBmB, unipolare)", "segnale in banda base, attorno a 0 Hz: va bene su un cavo"], ["Antenna e spettro radio", "si trasmette solo in una banda attorno a una portante"], ["Modulazione numerica (es. 64-QAM)", "porta i bit nella banda di frequenza opportuna", true], ["Componente continua", "via radio non si trasmette affatto"]]),
      text: "Una **codifica di linea** come **Manchester** o **nBmB** produce un segnale in **banda base**: occupa le frequenze basse, vicino allo **zero**. Su un cavo va benissimo.|Via **radio** non si può: un'antenna irradia bene solo attorno a una **frequenza portante**, e ogni servizio ha la sua **banda assegnata**. Serve una **modulazione numerica**, come il **64-QAM**, che sposta i bit nella **banda di frequenza opportuna**.|La componente continua via radio non passa proprio, quindi l'unipolare è il contrario di quello che serve." }),
    st({ at: "R", sl: "16-QAM", title: "16-QAM: 16 simboli, 4 bit per simbolo", pn: { qam: 16, lines: ["16 combinazioni di ampiezza e fase = 16 simboli", "log₂ 16 = 4 bit per ogni tempo di simbolo"] },
      tb: tab("Bit per simbolo", [["Simbolo", "un punto della costellazione: ampiezza e fase"], ["16-QAM", "16 simboli diversi → 4 bit per tempo di simbolo", true], ["Formula", "bit per simbolo = log₂ M"], ["Bit rate", "Rb = 4 × Rs (Rs = simboli al secondo)"]]),
      text: "**QAM** cambia insieme **ampiezza e fase** della portante. Ogni combinazione è un **simbolo**, un punto nella costellazione. Con **16-QAM** i punti sono **16**.|Con 16 simboli diversi si distinguono **16 combinazioni di bit**, cioè **4 bit** (2⁴ = 16). Quindi ogni **tempo di simbolo** porta **4 bit**: il punto evidenziato vale 1101.|Non 16 bit per simbolo, e non «simboli ogni tempo di bit»: è il simbolo che porta i bit. In generale **bit per simbolo = log₂ M**, e 64-QAM ne porta 6." }),
    st({ sl: "riepilogo", title: "Riepilogo: segnali", pn: { chain: 1, lines: ["Quantizzazione: unico passo non invertibile", "Radio: modulazione · M-QAM: log₂ M bit per simbolo"] },
      tb: tab("Da ricordare", [["Campionamento a fc ≥ 2B", "reversibile"], ["Quantizzazione", "errore non invertibile", true], ["Radio", "modulazione numerica, non codifica di linea", true], ["16-QAM", "4 bit per simbolo", true]]),
      text: "Il **campionamento**, fatto con frequenza almeno doppia della banda, è reversibile. La **quantizzazione** no: l'arrotondamento perde informazione.|Per trasmettere **via radio** serve una **modulazione numerica** che porti i bit nella banda giusta. Con **M-QAM** ogni simbolo porta **log₂ M** bit: 16-QAM ne porta 4." })
  ];
  return { id: "sig", title: "Segnali: campionamento, quantizzazione, modulazione", tag: "T3 · livello fisico", sub: "Nyquist, errore di quantizzazione, banda base e banda passante, costellazione 16-QAM e bit per simbolo.",
    nodes, links, steps, lanes: ["S", "T", "R"], topo: true, panel: s2 => sigPanel(s2.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
