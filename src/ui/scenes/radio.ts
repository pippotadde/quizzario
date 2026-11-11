import type { PanelData, SceneDef, Step, StepIn, StepTable } from "./types";
import { esc } from "../dom";

/* ===== Scena 25 · Canale radio e rete cellulare: fading, CDMA, handover e roaming (fase 4, blocco 20) ===== */
export function radioPanel(pn: PanelData | undefined) {
  if (!pn) return "";
  const T = (x: number, y: number, t: unknown, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${esc(t)}</text>`;
  const HL = "#f7d154", OK = "#4fe0a8", KO = "#ff6b81", BL = "#62a8ff", PU = "#c792ea", OR = "#ffb454", MU = "var(--st-mut)", IN = "var(--st-ink)";
  let s = "";
  if (pn.pow) {
    s += T(8, 104, "Potenza ricevuta mentre il terminale si muove", `fill:${HL};font-weight:700;font-size:11px`);
    const X = (t: number) => 44 + t * 290, Y = (db: number) => 124 + db * 1.6;
    s += `<line x1="44" y1="236" x2="336" y2="236" stroke="#7d8fb8"/><line x1="44" y1="236" x2="44" y2="120" stroke="#7d8fb8"/>` + T(336, 230, "tempo →", `fill:${MU};font-size:9px`, "end") + T(40, 118, "dBm", `fill:${MU};font-size:9px`, "end");
    const pl = (t: number) => 6 + 30 * t, sh = (t: number) => pl(t) + 5 * Math.sin(t * 7.3) + 3 * Math.sin(t * 13.1 + 1), fd = (t: number) => sh(t) + 4 * Math.sin(t * 97) + 3.2 * Math.sin(t * 151 + .4) + (Math.sin(t * 61) > .93 ? 12 : 0);
    const path = (f: { (t: number): number; (t: number): number; (t: number): number; (arg0: number): number; }, n: number) => { let d = ""; for (let i = 0; i <= n; i++) { const t = i / n; d += (i ? "L" : "M") + X(t).toFixed(1) + "," + Y(f(t)).toFixed(1); } return d; };
    const on = pn.pow;
    s += `<path d="${path(fd, 400)}" fill="none" stroke="${KO}" stroke-width="${on === 2 ? 1.6 : 1}" stroke-opacity="${on === 2 ? 1 : .55}"/>`;
    s += `<path d="${path(sh, 80)}" fill="none" stroke="${OR}" stroke-width="1.6" stroke-opacity=".8"/>` + `<path d="${path(pl, 10)}" fill="none" stroke="${BL}" stroke-width="2" stroke-dasharray="5 3"/>`;
    s += T(X(.02), 258, "- - path loss (distanza)", `fill:${BL};font-size:8.5px`) + T(X(.37), 258, "— shadowing (ostacoli fissi)", `fill:${OR};font-size:8.5px`) + T(X(.83), 258, "— fading", `fill:${KO};font-size:8.5px;font-weight:700`);
    if (on === 2) s += T(X(.6), 140, "variazioni rapide: cammini multipli", `fill:${KO};font-size:9px;font-weight:700`, "middle") + T(X(.6), 151, "e ostacoli in movimento", `fill:${KO};font-size:9px;font-weight:700`, "middle");
  }
  if (pn.cdma) {
    s += T(8, 104, "Tre modi di dividere lo stesso canale", `fill:${HL};font-weight:700;font-size:11px`);
    const C = [BL, OK, PU], panel = (x0: number, lab: string, kind: string, hl?: number|undefined) => { const w = 92, h = 92, y0 = 128;
      s += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="4" fill="none" stroke="${hl ? HL : "#7d8fb8"}" stroke-width="${hl ? 2 : 1}"/>` + T(x0 + w / 2, y0 + h + 15, lab, `fill:${hl ? HL : IN};font-weight:700;font-size:10px`, "middle");
      for (let k = 0; k < 3; k++) {
        if (kind === "f") s += `<rect x="${x0 + 3}" y="${y0 + 3 + k * 29}" width="${w - 6}" height="26" rx="3" fill="${C[k]}" fill-opacity=".45"/>`;
        if (kind === "t") s += `<rect x="${x0 + 3 + k * 29}" y="${y0 + 3}" width="26" height="${h - 6}" rx="3" fill="${C[k]}" fill-opacity=".45"/>`;
        if (kind === "c") s += `<rect x="${x0 + 3 + k * 4}" y="${y0 + 3 + k * 4}" width="${w - 14}" height="${h - 14}" rx="3" fill="${C[k]}" fill-opacity=".22" stroke="${C[k]}"/>`; }
      if (kind === "c") s += T(x0 + w / 2, y0 + h / 2 + 4, "codici diversi", `fill:${IN};font-size:9px`, "middle"); };
    panel(16, "FDMA", "f"); panel(134, "TDMA", "t"); panel(252, "CDMA", "c", 1);
    s += T(10, 124, "frequenza ↑  tempo →", `fill:${MU};font-size:8.5px`);
  }
  if (pn.cell) {
    s += T(8, 104, pn.cell === 1 ? "Handover: la chiamata continua nella cella vicina" : "Roaming: la rete trova il terminale in qualunque cella", `fill:${HL};font-weight:700;font-size:11px`);
    const r = 34, H = r * Math.sqrt(3) / 2, hex = (cx: number, cy: number, c: string, lab: string) => { let p = ""; for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k; p += `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)} `; } return `<polygon points="${p}" fill="${c}" fill-opacity=".1" stroke="${c}" stroke-opacity=".7"/>` + T(cx, cy - H + 12, lab, `fill:${c};font-size:9px`, "middle"); };
    const cells: [number, number, string][] = [[70, 184, "A"], [121, 184 - H, "B"], [121, 184 + H, "C"], [172, 184, "D"], [223, 184 - H, "E"], [223, 184 + H, "F"], [274, 184, "G"]];
    cells.forEach(([x, y, l]) => s += hex(x, y, pn.cell === 2 && "EFG".includes(l) ? PU : BL, "cella " + l));
    if (pn.cell === 1) {
      s += `<circle cx="70" cy="190" r="3" fill="${BL}"/><circle cx="172" cy="190" r="3" fill="${OK}"/>` + `<line x1="76" y1="180" x2="158" y2="180" stroke="${HL}" stroke-width="2" stroke-dasharray="4 3"/><circle cx="158" cy="180" r="6" fill="${HL}"/>` + T(118, 172, "si sposta", `fill:${HL};font-size:9px`, "middle");
      s += `<line x1="172" y1="190" x2="158" y2="180" stroke="${OK}" stroke-width="2"/>` + T(200, 252, "connessione passata alla stazione di D", `fill:${OK};font-size:9px`, "middle");
    } else {
      s += `<circle cx="274" cy="196" r="6" fill="${HL}"/>` + T(274, 254, "terminale in attesa", `fill:${HL};font-size:8.5px`, "middle");
      s += `<rect x="8" y="112" width="92" height="28" rx="5" fill="${PU}" fill-opacity=".18" stroke="${PU}"/>` + T(54, 124, "registro posizioni", `fill:${PU};font-size:8.5px;font-weight:700`, "middle") + T(54, 135, "«è nell'area E-F-G»", `fill:${IN};font-size:8.5px`, "middle");
      s += T(300, 120, "chiamata in arrivo → cerca qui", `fill:${OK};font-size:9px`, "end");
    }
  }
  const n = (pn.lines || []).length, y0 = 300 - n * 15;
  (pn.lines || []).forEach((l: unknown, k: number) => s += T(10, y0 + k * 15, l, k === n - 1 ? "fill:#4fe0a8;font-weight:700" : "fill:var(--st-ink)"));
  return s;
}
export const radio: SceneDef = (() => {
  const nodes = [{ id: "B1", name: "Stazione A", short: "BS A", sub: "base station", x: 48, y: 46, icon: "router" }, { id: "M", name: "Cellulare", short: "Tel", sub: "in movimento", x: 180, y: 46, icon: "pc" }, { id: "B2", name: "Stazione D", short: "BS D", sub: "base station", x: 312, y: 46, icon: "router" }];
  const links = [{ id: "B1-M", a: "B1", b: "M" }, { id: "M-B2", a: "M", b: "B2" }];
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const st = (o: StepIn): Step => Object.assign({ at: "M", pkt: [], sx: "Qui conta il canale radio, non le trame." }, o);
  const steps: Step[] = [
    st({ sl: "canale radio reale", title: "Canale radio reale: tre effetti sulla potenza", pn: { pow: 1, lines: ["Path loss: lento, con la distanza · shadowing: ostacoli fissi", "Fading: variazioni rapide sopra tutto il resto"] },
      tb: tab("Cosa fa variare la potenza ricevuta", [["Path loss", "diminuzione con la distanza dal trasmettitore"], ["Shadowing", "ostacoli fissi (edifici, colline): variazioni lente"], ["Fading", "variazioni rapide e profonde"], ["Interferenza", "altri trasmettitori alla stessa frequenza: è un disturbo, non fading"]]),
      text: "Su un canale **radio mobile** la potenza ricevuta cambia per tre motivi diversi. Il **path loss** la fa calare con la **distanza**, lentamente. Lo **shadowing** la abbassa quando un **ostacolo fisso** (un palazzo, una collina) si mette in mezzo.|Sopra questi due c'è il **fading**: oscillazioni **rapide e profonde**, anche di decine di dB su pochi centimetri o millisecondi." }),
    st({ sl: "fading", title: "Fading: variazioni rapide da cammini multipli e ostacoli in movimento", pn: { pow: 2, lines: ["Il segnale arriva da più cammini e si somma o si annulla", "Ostacoli in movimento → la potenza varia rapidamente"] },
      tb: tab("Fading, sì o no", [["Rapida variazione della potenza, per ostacoli in movimento (cammini multipli)", "sì: è il fading", true], ["Diminuzione con la distanza", "no: path loss"], ["Variazione per sorgenti alla stessa frequenza", "no: interferenza"], ["Attenuazione per pioggia e neve", "no: attenuazione atmosferica"]]),
      text: "Il segnale arriva al ricevitore da **più cammini**: diretto, riflesso dai palazzi, diffuso dalle auto. Le copie hanno ritardi diversi e si **sommano** o si **annullano** a seconda delle fasi.|Se il terminale o gli **ostacoli si muovono**, quelle fasi cambiano di continuo e la potenza ricevuta **varia rapidamente**: è il **fading**.|Non è il calo con la distanza (path loss), non è il disturbo di altre sorgenti sulla stessa frequenza (interferenza) e non è l'attenuazione di pioggia e neve." }),
    st({ sl: "CDMA", title: "CDMA: tutti nella stessa banda e nello stesso tempo", pn: { cdma: 1, lines: ["FDMA divide le frequenze, TDMA il tempo", "CDMA: stessa banda, stesso tempo, codici diversi"] },
      tb: tab("Divisione di codice", [["FDMA / TDMA", "ognuno ha la sua fetta di frequenza o di tempo"], ["CDMA", "ognuno moltiplica i bit per un suo codice; il ricevitore separa con lo stesso codice"], ["Da sola", "funziona senza essere accoppiata a tempo o frequenza", true], ["Non è", "un caso di sola divisione di tempo o di frequenza"], ["Multiplazione e commutazione", "la prima divide il mezzo, la seconda è il lavoro del nodo"]]),
      text: "Con **FDMA** ogni utente ha la sua banda, con **TDMA** il suo intervallo di tempo. Con la **divisione di codice** (CDMA) tutti trasmettono **nella stessa banda e nello stesso tempo**: ogni utente moltiplica i suoi bit per un **codice** diverso, e il ricevitore, usando lo stesso codice, estrae solo il segnale che gli interessa.|Quindi il CDMA **non è** un caso particolare di divisione di tempo o di frequenza, e **non richiede necessariamente** di essere accoppiato a nessuna delle due (nei sistemi reali spesso lo è, ma non è obbligatorio).|E non c'entra con la commutazione: la **multiplazione** divide il **mezzo**, la **commutazione** è quello che fa il **nodo**." }),
    st({ at: "B2", sl: "handover", title: "Handover: la connessione passa alla cella vicina", pn: { cell: 1, lines: ["Il terminale in chiamata esce dalla cella A ed entra in D", "La connessione continua: è l'handover, non il roaming"] },
      tb: tab("Rete cellulare", [["Cella", "area servita da una stazione base"], ["Handover", "la connessione resta attiva passando in una cella adiacente"], ["Celle sovrapposte", "è la copertura, non ha un nome speciale"]]),
      text: "Il territorio è diviso in **celle**, ognuna servita da una **stazione base**. Un utente in chiamata si sposta dalla cella A alla cella D.|La rete **trasferisce la connessione** alla nuova stazione base senza farla cadere: questo è l'**handover** (o handoff). Non è il roaming, anche se nel linguaggio comune si confondono." }),
    st({ at: "B1", sl: "roaming", title: "Roaming: rintracciare il terminale dovunque sia", pn: { cell: 2, lines: ["La rete tiene traccia dell'area in cui si trova il terminale", "Roaming: raggiungerlo indipendentemente dalla cella"] },
      tb: tab("Roaming", [["Definizione (lucidi)", "possibilità di rintracciare un terminale indipendentemente dalla cella in cui si trova", true], ["Come", "il terminale aggiorna la sua posizione, la rete la registra"], ["Non è", "la persistenza della connessione cambiando cella (handover)"], ["Non è", "la sovrapposizione delle celle o la velocità del terminale"]]),
      text: "Il terminale si sposta anche quando **non è in chiamata**. Ogni tanto comunica alla rete in che **area** si trova, e la rete lo **registra**.|Quando arriva una chiamata, la rete sa dove cercarlo e lo raggiunge **in qualunque cella** sia. Questa possibilità di **rintracciare il terminale indipendentemente dalla cella** è quello che il corso chiama **roaming**.|Attenzione: questa domanda nella raccolta è segnata come dubbia. Nel linguaggio comune «roaming» è anche usare la rete di un altro operatore, all'estero. Mantenere la connessione cambiando cella è invece l'**handover**." }),
    st({ sl: "riepilogo", title: "Riepilogo: radio e celle", pn: { pow: 2, lines: ["Fading: variazioni rapide · CDMA: codici, anche da solo", "Handover: connessione che continua · roaming: rintracciabilità"] },
      tb: tab("Da ricordare", [["Fading", "rapida variazione della potenza per ostacoli in movimento", true], ["CDMA", "non richiede di essere accoppiato a tempo o frequenza", true], ["Handover", "la connessione continua nella cella adiacente"], ["Roaming", "rintracciare il terminale in qualunque cella", true]]),
      text: "Il **fading** è la variazione **rapida** della potenza ricevuta dovuta a cammini multipli e **ostacoli in movimento**. La **divisione di codice** separa gli utenti con codici diversi e può funzionare **da sola**.|Nella rete cellulare l'**handover** fa continuare la connessione nella cella vicina, il **roaming** permette di **rintracciare** il terminale ovunque si trovi." })
  ];
  return { id: "radio", title: "Canale radio e rete cellulare", tag: "T3 · livello fisico", sub: "Path loss, shadowing e fading, divisione di codice, handover e roaming nelle celle.",
    nodes, links, steps, lanes: ["B1", "M", "B2"], topo: true, panel: s2 => radioPanel(s2.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
