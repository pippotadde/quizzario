import type { PanelData, SceneDef, Step, StepIn, StepTable } from "./types";
import { esc } from "../dom";

export function seqPanel(pn: PanelData | undefined) {
  if (!pn) return "";
  const T = (x: number, y: number, t: unknown, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${esc(t)}</text>`;
  const HL = "#f7d154", OK = "#4fe0a8", KO = "#ff6b81", DA = "#62a8ff", AC = "#c792ea", MU = "var(--st-mut)", IN = "var(--st-ink)";
  const arr = (x1: number, y1: number, x2: number, y2: number, c: string, lab?: string|undefined, dash?: number|undefined) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 6;
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="1.8"${dash ? ' stroke-dasharray="4 3"' : ""}/><polygon points="${x2},${y2} ${x2 - h * Math.cos(a - .4)},${y2 - h * Math.sin(a - .4)} ${x2 - h * Math.cos(a + .4)},${y2 - h * Math.sin(a + .4)}" fill="${c}"/>` +
      (lab ? T((x1 + x2) / 2, (y1 + y2) / 2 - 3, lab, `fill:${c};font-size:9px;font-weight:700`, "middle") : ""); };
  let s = "";
  if (pn.chan) {
    s += T(8, 104, "Lo stesso ordine di partenza, due canali diversi", `fill:${HL};font-weight:700;font-size:11px`);
    const row = (y: number, lab: string, order: number[], c: string) => { s += T(8, y - 14, lab, `fill:${c};font-weight:700;font-size:9.5px`) + `<line x1="40" y1="${y}" x2="330" y2="${y}" stroke="#7d8fb8"/>` + T(30, y + 4, "Tx", `fill:${MU};font-size:9px`, "end") + T(336, y + 4, "Rx", `fill:${MU};font-size:9px`);
      order.forEach((n, k: number) => { const x = 190 + k * 34; s += `<rect x="${x}" y="${y - 10}" width="26" height="20" rx="4" fill="${c}" fill-opacity=".25" stroke="${c}"/>` + T(x + 13, y + 4, String(n), `fill:${IN};font-weight:700`, "middle"); }); };
    row(144, "Sequenziale (un cavo, un collegamento punto-punto)", [1, 2, 3, 4], OK);
    row(210, "Non sequenziale (rete con percorsi diversi)", [2, 1, 4, 3], KO);
    s += T(40, 236, "arrivano in ordine diverso, e una copia vecchia può arrivare molto tardi", `fill:${MU};font-size:8.5px`);
  }
  if (pn.sw) {
    s += T(8, 104, "Stop-and-Wait con 1 bit su canale non sequenziale", `fill:${HL};font-weight:700;font-size:11px`);
    const XT = 72, XR = 300;
    s += `<line x1="${XT}" y1="114" x2="${XT}" y2="262" stroke="#7d8fb8"/><line x1="${XR}" y1="114" x2="${XR}" y2="262" stroke="#7d8fb8"/>` + T(XT, 112, "Tx", `fill:${MU};font-size:9px`, "middle") + T(XR, 112, "Rx", `fill:${MU};font-size:9px`, "middle");
    const L = (y: number, t: string, c: string) => T(XT - 5, y + 3, t, `fill:${c};font-size:9px;font-weight:700`, "end"), Rl = (y: number, t: string) => T(XR + 5, y + 3, t, `fill:${AC};font-size:9px;font-weight:700`);
    s += arr(XT, 120, XR, 246, DA, "", 1) + L(120, "D0 = A", DA) + T(XT - 5, 131, "rallenta", `fill:${MU};font-size:8px`, "end");
    s += L(148, "di nuovo A", DA) + T(XT - 5, 140, "timeout", `fill:${HL};font-size:8px`, "end") + arr(XT, 148, XR, 160, DA);
    s += arr(XR, 162, XT, 174, AC) + Rl(162, "ACK 1");
    s += arr(XT, 180, XR, 192, DA) + L(180, "D1 = B", DA) + arr(XR, 194, XT, 206, AC) + Rl(194, "ACK 0");
    s += `<line x1="${XT}" y1="212" x2="170" y2="228" stroke="${DA}" stroke-width="1.8"/>` + L(212, "D0 = C", DA) + T(176, 232, "× perso", `fill:${KO};font-size:9.5px;font-weight:700`);
    s += `<circle cx="${XR}" cy="246" r="5" fill="${KO}"/>` + T(XR - 8, 258, "la copia vecchia A arriva: ha il numero 0, la prende per C", `fill:${KO};font-size:8.5px;font-weight:700`, "end");
  }
  if (pn.ring) {
    s += T(8, 104, "Il numero di sequenza gira in tondo: 2ᵏ valori", `fill:${HL};font-weight:700;font-size:11px`);
    const ring = (cx: number, k: number, hl: number) => { const n = 2 ** k, r = 40, cy = 172;
      s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${hl ? OK : KO}" stroke-opacity=".5" stroke-width="2"/>` + T(cx, 242, `k = ${k} bit: ${n} numeri`, `fill:${hl ? OK : KO};font-weight:700`, "middle") + T(cx, 255, `lo 0 torna dopo ${n} PDU`, `fill:${MU};font-size:9px`, "middle");
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        s += `<circle cx="${x}" cy="${y}" r="9" fill="${i === 0 ? HL : "#22325a"}"/>` + T(x, y + 3.5, String(i), `fill:${i === 0 ? "#0d1428" : IN};font-size:9px;font-weight:700`, "middle"); } };
    ring(95, 1, 0); ring(265, 3, 1);
  }
  if (pn.life) {
    s += T(8, 104, "Una copia vecchia è pericolosa finché esiste", `fill:${HL};font-weight:700;font-size:11px`);
    const X = (t: number) => 40 + t * 29, xr = X(8);
    s += `<line x1="${xr}" y1="114" x2="${xr}" y2="236" stroke="${HL}" stroke-dasharray="3 3"/>` + T(xr, 248, "il numero 0 viene riusato", `fill:${HL};font-size:9px`, "middle");
    s += `<line x1="40" y1="236" x2="340" y2="236" stroke="#7d8fb8"/>` + T(340, 260, "tempo →", `fill:${MU};font-size:9px`, "end");
    const bar = (y: number, t1: number, c: string, lab: string, more?: number|undefined) => s += T(40, y - 8, lab, `fill:${c};font-size:9.5px;font-weight:700`) + `<rect x="${X(0)}" y="${y}" width="${X(t1) - X(0)}" height="12" rx="3" fill="${c}" fill-opacity=".55"/>` + (more ? `<polygon points="${X(t1)},${y - 3} ${X(t1) + 9},${y + 6} ${X(t1)},${y + 15}" fill="${c}"/>` : "");
    bar(134, 9.8, KO, "vita illimitata: la copia può arrivare dopo il riuso", 1);
    bar(176, 5, OK, "vita massima limitata (es. TTL): sparisce prima");
    s += T(40, 214, "più bit spostano più avanti la linea del riuso", `fill:${MU};font-size:9px`);
  }
  if (pn.win) {
    s += T(8, 104, "Canale sequenziale, numeri non ciclici, Wt = 4, Wr = 2", `fill:${HL};font-weight:700;font-size:11px`);
    const X = (n: number) => 64 + n * 23, cell = (y: number, a: number, b: number, c: string) => `<rect x="${X(a) - 2}" y="${y - 2}" width="${X(b + 1) - X(a) + 2}" height="20" rx="5" fill="${c}" fill-opacity=".22" stroke="${c}" stroke-width="1.6"/>`;
    for (let n = 0; n < 12; n++) s += T(X(n) + 10, 122, String(n), `fill:${MU};font-size:9px`, "middle");
    const rows: [number, string, number, number, string, string][] = [[134, "Tx", 4, 7, DA, ""], [160, "Rx (A)", 8, 9, OK, "tutto ricevuto"], [186, "Rx (B, D)", 6, 7, OK, "ricevitore avanti di 2"], [212, "Rx (C)", 2, 3, KO, "ricevitore indietro: impossibile"]];
    rows.forEach(([y, lab, a, b, c, note]) => { s += T(8, y + 12, lab, `fill:${c};font-weight:700;font-size:9.5px`) + cell(y, a, b, c);
      for (let n = a; n <= b; n++) s += `<rect x="${X(n)}" y="${y}" width="20" height="16" rx="3" fill="${c}" fill-opacity=".45"/>`;
      if (note) s += T(X(b + 1) + 6, y + 12, note, `fill:${c === KO ? KO : MU};font-size:8.5px`); });
    s += `<line x1="${X(2) - 4}" y1="208" x2="${X(4)}" y2="232" stroke="${KO}" stroke-width="2"/><line x1="${X(4)}" y1="208" x2="${X(2) - 4}" y2="232" stroke="${KO}" stroke-width="2"/>`;
  }
  const n = (pn.lines || []).length, y0 = 300 - n * 15;
  (pn.lines || []).forEach((l: unknown, k: number) => s += T(10, y0 + k * 15, l, k === n - 1 ? "fill:#4fe0a8;font-weight:700" : "fill:var(--st-ink)"));
  return s;
}
export const seqnum: SceneDef = (() => {
  const nodes = [{ id: "T", name: "Trasmettitore", short: "Tx", sub: "", x: 56, y: 46, icon: "pc" }, { id: "R", name: "Ricevitore", short: "Rx", sub: "", x: 304, y: 46, icon: "pc" }];
  const links = [{ id: "T-R", a: "T", b: "R" }];
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const st = (o: StepIn): Step => Object.assign({ at: "T", pkt: [], sx: "Qui contano i numeri di sequenza, non i campi della trama." }, o);
  const steps: Step[] = [
    st({ sl: "sequenziale o no", title: "Canale sequenziale e non sequenziale", pn: { chan: 1, lines: ["Sequenziale: le PDU arrivano nell'ordine di partenza", "Non sequenziale: possono superarsi e arrivare in ritardo"] },
      tb: tab("Due tipi di canale", [["Sequenziale", "non inverte l'ordine: un collegamento punto-punto"], ["Non sequenziale", "può invertire l'ordine: una rete in cui le PDU prendono strade diverse"], ["Il rischio", "una copia vecchia e ritardata arriva quando il suo numero è già stato riusato"]]),
      text: "Un canale è **sequenziale** se le PDU arrivano **nello stesso ordine** in cui sono partite, come su un cavo punto-punto. È **non sequenziale** se possono **superarsi**: per esempio in una rete a datagram, dove PDU diverse prendono strade diverse e alcune restano in coda più a lungo.|Il problema non è solo l'ordine. Una **copia vecchia**, per esempio una PDU ritrasmessa dopo un timeout, può restare in giro e arrivare **molto in ritardo**, quando il suo **numero di sequenza** è già stato **riusato** per una PDU nuova." }),
    st({ at: "R", sl: "Stop-and-Wait in crisi", title: "Stop-and-Wait con un bit: perdita e blocco", pn: { sw: 1, lines: ["Con un bit lo 0 torna subito: la copia vecchia sembra nuova", "Si perde informazione, e si può arrivare al blocco"] },
      tb: tab("Stop-and-Wait su canale non sequenziale", [["Numerazione", "1 bit: 0, 1, 0, 1…"], ["Cosa succede", "una copia vecchia di D0 arriva quando si aspetta il nuovo D0"], ["Effetto", "il ricevitore accetta il dato vecchio, quello nuovo va perso"], ["Fino a", "perdita di informazione e blocco degli algoritmi", true]]),
      text: "Il trasmettitore manda **D0** con il dato A, che però **rallenta** in rete. Scade il **timeout** e D0 viene **ritrasmesso**: questa copia arriva, il ricevitore conferma, e si prosegue con **D1**.|Con **un solo bit** i numeri si ripetono subito: il dato successivo C riparte con il numero **0**. Se proprio adesso arriva la **copia vecchia** di D0, il ricevitore non ha modo di distinguerla e la prende per **C**. Il dato vero C si perde.|Nelle slide c'è anche il caso in cui riscontri e copie si incrociano fino a far **bloccare** il protocollo. Quindi su un canale non sequenziale Stop-and-Wait può dare **perdita di informazione e blocco**." }),
    st({ sl: "più bit di numerazione", title: "Più bit: il numero si ripete più tardi", pn: { ring: 1, lines: ["Con k bit i numeri sono 2ᵏ, poi si ricomincia", "Più bit → il riuso arriva dopo → protocollo più robusto"] },
      tb: tab("Bit di numerazione", [["k bit", "2ᵏ numeri di sequenza, poi il ciclo ricomincia"], ["1 bit", "lo 0 torna dopo 2 PDU: una copia vecchia lo ritrova presto"], ["Più bit", "lo 0 torna molto dopo: più robusto su canale non sequenziale", true], ["Non servono", "ACK cumulativi, campi di indirizzo, finestre uguali"]]),
      text: "Con **k bit** ci sono **2ᵏ numeri** di sequenza: finiti quelli, si ricomincia da 0. Con 1 bit lo 0 torna dopo 2 PDU, con 3 bit dopo 8.|Più il ciclo è lungo, più tempo passa prima che un numero venga **riusato**. Una copia vecchia e ritardata ha quindi molte meno probabilità di trovare in attesa una PDU nuova con lo **stesso numero**.|Per questo, su un canale non sequenziale, aumentare i **bit di numerazione** rende il protocollo più robusto. ACK cumulativi, campi di indirizzo o finestre uguali non risolvono questa confusione." }),
    st({ sl: "tempo di vita limitato", title: "Più bit e tempo di vita limitato", pn: { life: 1, lines: ["La copia vecchia deve sparire prima del riuso del suo numero", "Più bit + tempo di vita limitato → niente blocchi né perdite"] },
      tb: tab("Le due contromisure insieme", [["Più di 1 bit", "il riuso di un numero arriva più tardi"], ["Tempo di vita limitato", "una PDU vecchia viene eliminata dalla rete (es. TTL)"], ["Insieme", "la copia vecchia sparisce prima che il suo numero torni", true], ["Vita illimitata", "una copia può ricomparire dopo qualsiasi tempo"]]),
      text: "I bit in più spostano il riuso più avanti, ma da soli non bastano: se una PDU può restare in rete **per sempre**, prima o poi ricompare dopo il riuso del suo numero.|Serve anche un **tempo di vita massimo** per le PDU, come il **TTL** di IP: passato quel tempo la copia viene eliminata.|La regola è che la copia più vecchia possibile deve **sparire prima** che il suo numero torni in uso. Quindi **più di 1 bit di numerazione** e **tempo di vita limitato**, insieme." }),
    st({ at: "R", sl: "dove stanno le finestre", title: "Canale sequenziale: il ricevitore non resta mai indietro", pn: { win: 1, lines: ["La finestra Tx avanza solo con gli ACK", "Gli ACK partono dopo che il ricevitore è avanzato"] },
      tb: tab("Posizioni possibili (numeri non ciclici)", [["Rx tutta oltre Tx", "possibile: tutto ricevuto, ACK non ancora arrivati"], ["Rx avanti, in parte sovrapposta", "possibile: alcuni ACK in viaggio"], ["Inizio Rx prima dell'inizio Tx", "impossibile: il ricevitore sarebbe indietro", true]]),
      text: "Con un canale **sequenziale** e numeri **non ciclici** le due finestre si muovono in un ordine preciso. Il ricevitore avanza quando **riceve** le PDU e solo dopo manda gli **ACK**. Il trasmettitore avanza solo quando gli ACK **arrivano**.|Quindi il ricevitore può essere **alla pari o avanti**, anche tutto oltre la finestra di trasmissione se gli ACK sono ancora in viaggio. Non può mai essere **indietro**: il primo numero della finestra di ricezione non è mai più piccolo del primo della finestra di trasmissione." }),
    st({ sl: "riepilogo", title: "Riepilogo: numerazione e canali", pn: { ring: 1, lines: ["Canale non sequenziale: rischio copie vecchie con numeri riusati", "Più bit + tempo di vita limitato. Rx mai indietro rispetto a Tx"] },
      tb: tab("Da ricordare", [["Stop-and-Wait su canale non sequenziale", "perdita di informazione e anche blocco"], ["Contromisure", "più di 1 bit di numerazione e tempo di vita limitato", true], ["Più robusto", "aumentare i bit di numerazione"], ["Canale sequenziale", "il ricevitore non è mai indietro rispetto al trasmettitore"]]),
      text: "Su un canale **non sequenziale** una copia vecchia può arrivare quando il suo numero è già stato riusato. Con Stop-and-Wait a un bit questo porta a **perdita di informazione** e anche al **blocco**.|Le contromisure sono **più bit di numerazione**, che allungano il ciclo, e un **tempo di vita limitato**, che fa sparire le copie vecchie. Su un canale **sequenziale** invece la finestra di ricezione non resta mai **indietro** rispetto a quella di trasmissione." })
  ];
  return { id: "seqnum", title: "Numerazione e canali non sequenziali", tag: "T4 · protocolli a finestra", sub: "Copie vecchie e numeri riusati, Stop-and-Wait in crisi, più bit e tempo di vita limitato, posizione delle finestre.",
    nodes, links, steps, lanes: ["T", "R"], topo: true, panel: s2 => seqPanel(s2.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
