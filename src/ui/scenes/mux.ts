import type { PanelData, SceneDef, Step, StepIn, StepTable, Frame } from "./types";
import { esc } from "../dom";

export function muxPanel(pn: PanelData | undefined) {
  if (!pn) return "";
  const T = (x: number, y: number, t: unknown, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${esc(t)}</text>`;
  const C = ["#62a8ff", "#ffb454", "#4fe0a8"], H = "fill:#f7d154;font-weight:700;font-size:11px";
  const AR = (x1: number, y1: number, x2: number, y2: number, c: string, dash?: number|undefined) => { const a = Math.atan2(y2 - y1, x2 - x1), hx = x2 - 7 * Math.cos(a), hy = y2 - 7 * Math.sin(a);
    return `<line x1="${x1}" y1="${y1}" x2="${hx}" y2="${hy}" stroke="${c}" stroke-width="2"${dash ? ` stroke-dasharray="4 3"` : ""}/><path d="M${x2},${y2}L${hx - 4 * Math.sin(a)},${hy + 4 * Math.cos(a)}L${hx + 4 * Math.sin(a)},${hy - 4 * Math.cos(a)}z" fill="${c}"/>`; };
  let s = "";
  if (pn.k === "def") {
    s += T(90, 104, "MULTIPLAZIONE", H, "middle") + T(270, 104, "ACCESSO MULTIPLO", H, "middle");
    s += `<line x1="180" y1="96" x2="180" y2="250" stroke="#22325a" stroke-dasharray="3 3"/>`;
    [0, 1, 2].forEach(k => { const y = 130 + k * 26; s += `<circle cx="22" cy="${y}" r="6" fill="${C[k]}"/>` + AR(30, y, 72, 162, C[k]); });
    s += `<rect x="74" y="146" width="32" height="32" rx="5" fill="none" stroke="var(--st-ink)" stroke-width="1.6"/>` + T(90, 166, "MUX", "font-size:9px;fill:var(--st-ink);font-weight:700", "middle");
    s += `<line x1="106" y1="162" x2="168" y2="162" stroke="var(--st-ink)" stroke-width="3"/>` + T(90, 200, "1 solo trasmettitore", "fill:var(--st-ink)", "middle") + T(90, 214, "nello stesso punto", "fill:var(--st-mut);font-size:9px", "middle");
    [0, 1, 2].forEach(k => { const x = 204 + k * 40; s += `<circle cx="${x}" cy="128" r="7" fill="${C[k]}"/>` + AR(x, 136, x, 164, C[k]); });
    s += `<line x1="196" y1="168" x2="330" y2="168" stroke="var(--st-ink)" stroke-width="3"/><rect x="326" y="158" width="20" height="20" rx="4" fill="none" stroke="var(--st-ink)" stroke-width="1.6"/>` + T(336, 192, "Rx", "fill:var(--st-ink);font-size:9px", "middle");
    s += T(270, 214, "tanti trasmettitori, in punti diversi", "fill:var(--st-ink)", "middle") + T(270, 228, "sullo stesso canale", "fill:var(--st-mut);font-size:9px", "middle");
  }
  if (pn.k === "fdm" || pn.k === "tdm") {
    const X0 = 46, X1 = 340, Y0 = pn.k === "tdm" ? 132 : 118, Y1 = 238;
    s += T(8, 104, pn.k === "fdm" ? "FDM: ognuno la sua banda, sempre" : "TDM: ognuno il suo slot, a turno", H);
    s += `<line x1="${X0}" y1="${Y1}" x2="${X1}" y2="${Y1}" stroke="#7d8fb8"/><line x1="${X0}" y1="${Y1}" x2="${X0}" y2="${Y0 - 6}" stroke="#7d8fb8"/>` + T(X1, Y1 + 13, "tempo →", "fill:var(--st-mut);font-size:9px", "end") + T(X0 - 6, Y0 + 4, "freq.", "fill:var(--st-mut);font-size:9px", "end");
    if (pn.k === "fdm") [0, 1, 2].forEach(k => { const h = (Y1 - Y0) / 3, y = Y0 + k * h; s += `<rect x="${X0 + 2}" y="${y + 3}" width="${X1 - X0 - 4}" height="${h - 6}" rx="4" fill="${C[k]}" fill-opacity=".55"/>` + T(X0 + 10, y + h / 2 + 3, "sorgente " + (k + 1) + " · banda f" + (k + 1), "fill:var(--st-ink);font-weight:700"); });
    else { const n = 9, w = (X1 - X0) / n, idle = pn.idle || [];
      for (let k = 0; k < n; k++) { const o = k % 3, x = X0 + k * w, em = idle.includes(k);
        s += em ? `<rect x="${x + 2}" y="${Y0 + 2}" width="${w - 4}" height="${Y1 - Y0 - 4}" rx="4" fill="none" stroke="${C[o]}" stroke-dasharray="3 3"/>` + T(x + w / 2, Y0 + 64, "vuoto", `fill:${C[o]};font-size:8.5px`, "middle")
          : `<rect x="${x + 2}" y="${Y0 + 2}" width="${w - 4}" height="${Y1 - Y0 - 4}" rx="4" fill="${C[o]}" fill-opacity=".6"/>`;
        s += T(x + w / 2, Y0 + 18, "S" + (o + 1), "fill:var(--st-ink);font-weight:700", "middle");
        if (o === 0) s += `<line x1="${x}" y1="${Y0 - 4}" x2="${x}" y2="${Y1}" stroke="var(--st-ink)" stroke-width="1.4"/>` + T(x + 3, Y0 - 6, "trama " + (k / 3 + 1), "fill:var(--st-mut);font-size:8.5px"); }
    }
  }
  if (pn.k === "stat") {
    s += T(8, 104, "Statistica: il canale va a chi ha dati adesso", H);
    const X0 = 64, w = 30, arr = [[0, 0], [0, 1], [2, 1], [1, 3], [0, 4], [2, 5], [2, 6], [1, 8]];
    [0, 1, 2].forEach(k => s += T(8, 128 + k * 20, "S" + (k + 1), `fill:${C[k]};font-weight:700`));
    arr.forEach(([o, t]) => s += `<rect x="${X0 + t * w + 2}" y="${118 + o * 20}" width="${w - 6}" height="13" rx="3" fill="${C[o]}" fill-opacity=".7"/>`);
    s += T(8, 198, "canale", "fill:var(--st-ink);font-weight:700") + `<line x1="${X0}" y1="192" x2="${X0 + 9 * w + 6}" y2="192" stroke="#7d8fb8"/>`;
    let t = 0; arr.slice().sort((a, b) => a[1] - b[1]).forEach(([o, ta]) => { t = Math.max(t, ta); s += `<rect x="${X0 + t * w + 2}" y="185" width="${w - 6}" height="14" rx="3" fill="${C[o]}"/>`; if (t > ta) s += T(X0 + t * w + w / 2 - 1, 213, "+" + (t - ta), "fill:#ff8fb1;font-size:9px", "middle"); t++; });
    s += T(X0, 230, "+n = slot di attesa in coda (buffer)", "fill:#ff8fb1;font-size:9px");
  }
  if (pn.k === "dove") {
    s += T(8, 104, "Che multiplazione usa ogni tipo di rete", H);
    [["Commutazione di circuito", "deterministica (TDM / FDM)", "#ff8fb1", "telefonia: canale fisso a velocità costante"], ["Pacchetto, circuito virtuale", "statistica", "#4fe0a8", "orientata alla connessione"], ["Pacchetto, datagram", "statistica", "#4fe0a8", "connectionless"]].forEach(([a, b, c, d], k) => { const y = 116 + k * 44;
      s += `<rect x="8" y="${y}" width="344" height="36" rx="7" fill="${c}" fill-opacity=".14" stroke="${c}"/>` + T(16, y + 15, a, "fill:var(--st-ink);font-weight:700") + T(344, y + 15, b, `fill:${c};font-weight:700`, "end") + T(16, y + 29, d, "fill:var(--st-mut);font-size:9px"); });
  }
  if (pn.k === "cell") {
    s += T(8, 104, pn.up ? "Uplink: tanti telefoni → una stazione base" : "Downlink: una stazione base → tutti", H);
    const bx = 180, by = 186; s += `<path d="M${bx - 10},${by + 30}L${bx},${by - 16}L${bx + 10},${by + 30}M${bx - 6},${by + 12}H${bx + 6}" fill="none" stroke="var(--st-ink)" stroke-width="2"/>` + T(bx, by + 44, "stazione base", "fill:var(--st-ink);font-size:9px", "middle");
    [[50, 136], [310, 136], [60, 236], [300, 236]].forEach(([x, y], k) => { const c = C[k % 3];
      s += `<rect x="${x - 6}" y="${y - 10}" width="12" height="20" rx="3" fill="none" stroke="${c}" stroke-width="2"/>`;
      const dx = bx - x, dy = by - 10 - y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      s += pn.up ? AR(x + ux * 14, y + uy * 14, bx - ux * 18, by - 10 - uy * 18, c) : AR(bx - ux * 18, by - 10 - uy * 18, x + ux * 14, y + uy * 14, "#7d8fb8", 1); });
    s += T(180, 120, pn.up ? "trasmettitori distribuiti → accesso multiplo" : "un solo trasmettitore → non è accesso multiplo", `fill:${pn.up ? "#4fe0a8" : "#ff8fb1"};font-size:9.5px;font-weight:700`, "middle");
  }
  if (pn.k === "ex") {
    s += T(90, 104, "ACCESSO MULTIPLO", "fill:#4fe0a8;font-weight:700;font-size:11px", "middle") + T(270, 104, "NON LO È", "fill:#ff8fb1;font-weight:700;font-size:11px", "middle");
    s += `<line x1="180" y1="96" x2="180" y2="250" stroke="#22325a" stroke-dasharray="3 3"/>`;
    [["Stazioni ALOHA → master", 225], ["Smartphone → stazione base", 210], ["PC Wi-Fi → access point", 225], ["Ethernet su bus (CSMA/CD)", 0]].forEach(([t, q], k) => s += T(10, 128 + k * 26, "✓ " + t, `fill:var(--st-ink);font-weight:${q && q === pn.q ? 700 : 400}`));
    [["Switch → porta d'uscita", "multiplazione", 225], ["Stazione base → terminali", "un trasmettitore", 210], ["Satellite TV a tutti", "diffusione", 210], ["Centrale telefonica", "commutazione", 210]].forEach(([t, w, q], k) => s += T(188, 128 + k * 26, "✕ " + t, `fill:var(--st-ink);font-weight:${q === pn.q ? 700 : 400}`) + T(200, 140 + k * 26, w, "fill:var(--st-mut);font-size:8.5px"));
  }
  const n = (pn.lines || []).length, y0 = 300 - n * 15;
  (pn.lines || []).forEach((l: unknown, k: number) => s += T(10, y0 + k * 15, l, k === n - 1 ? "fill:#4fe0a8;font-weight:700" : "fill:var(--st-ink)"));
  return s;
}
export const MUXQ: { items: [string, string, string][]; sel: Record<number, string | undefined>; html(): string; bind(): void } = { items: [["Smartphone che trasmettono verso la stazione base", "a", "Tanti trasmettitori in punti diversi sullo stesso canale verso un ricevitore."], ["Stazione base che trasmette verso i terminali", "n", "Un solo trasmettitore verso molti: è diffusione (o multiplazione), non accesso multiplo."], ["Switch che trasmette sulla sua porta di uscita", "n", "Lo switch è l'unico trasmettitore su quel link: mette in fila i pacchetti, quindi è multiplazione."], ["Stazioni ALOHA che trasmettono verso il master", "a", "Più stazioni condividono lo stesso canale radio: serve il protocollo ALOHA per regolare l'accesso."], ["PC con Wi-Fi che trasmettono verso l'access point", "a", "Più stazioni sullo stesso canale radio, regolate da CSMA/CA."], ["Satellite che trasmette la TV a tutti", "n", "Un solo trasmettitore che irradia verso tutti: diffusione."], ["Centrale locale di telefonia fissa", "n", "La centrale commuta le chiamate: è commutazione, non condivisione di un canale."]], sel: {},
  html() { return `<div class="muxq">${this.items.map(([t, a, e], k) => { const v = this.sel[k];
    return `<div class="r"><p>${esc(t)}</p><div class="bb"><button type="button" data-k="${k}" data-v="a" aria-pressed="${v === "a"}">Accesso multiplo</button><button type="button" data-k="${k}" data-v="n" aria-pressed="${v === "n"}">Non lo è</button></div>${v ? `<div class="${v === a ? "ok" : "ko"}">${v === a ? "Giusto. " : "No. "}${esc(e)}</div>` : ""}</div>`; }).join("")}</div>`; },
  bind() { document.querySelectorAll<HTMLElement>(".muxq button").forEach(b => b.onclick = () => { MUXQ.sel[+b.dataset.k!] = b.dataset.v; const box = b.closest(".muxq")!; box.outerHTML = MUXQ.html(); MUXQ.bind(); }); }
};
export const mux: SceneDef = (() => {
  const nodes = [{ id: "T", name: "Sorgenti", short: "Sorg.", sub: "", x: 56, y: 46, icon: "pc" }, { id: "R", name: "Ricevitore", short: "Rx", sub: "", x: 304, y: 46, icon: "pc" }];
  const links = [{ id: "T-R", a: "T", b: "R" }];
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const D = [{ p: ["T", "R"], c: "data" }];
  const st = (o: StepIn): Step => Object.assign({ at: "T", pkt: [], sx: "Nessuna trama: qui conta come si divide il canale." }, o);
  const steps: Step[] = [
    st({ sl: "due problemi", title: "Multiplazione e accesso multiplo: due problemi diversi", pn: { k: "def", lines: ["Multiplazione: i flussi si incontrano in un punto solo", "Accesso multiplo: i trasmettitori sono sparsi"] },
      tb: tab("La differenza", [["Multiplazione", "più flussi su un canale, con UN trasmettitore che li mette insieme", true], ["Accesso multiplo", "più trasmettitori, in punti diversi, sullo stesso canale", true], ["Chi decide", "multiplazione: il multiplatore · accesso multiplo: un protocollo MAC"], ["Commutazione", "altra cosa: come si attraversa la rete da nodo a nodo"]]),
      text: "Più sorgenti vogliono usare **lo stesso canale**. Ci sono due casi diversi.|**Multiplazione**: i flussi arrivano tutti in **un punto solo** (un multiplatore, un nodo, uno switch) e lì **un solo trasmettitore** li mette sul canale. Sa tutto di tutti, quindi organizza lui.|**Accesso multiplo**: i trasmettitori sono **tanti, in punti diversi**, e condividono lo stesso canale verso un ricevitore. Nessuno vede le code degli altri: serve un **protocollo di accesso** (ALOHA, CSMA…) per non sovrapporsi.|Non confondere con la **commutazione**, che riguarda come i dati attraversano la rete da un nodo all'altro." }),
    st({ sl: "FDM", title: "Multiplazione di frequenza (FDM): tutti insieme, bande diverse", moves: D, pn: { k: "fdm", lines: ["Le sorgenti trasmettono nello stesso istante", "Contemporaneità → multiplazione di frequenza"] },
      tb: tab("FDM (Frequency Division Multiplexing)", [["Risorsa divisa", "la banda: a ogni sorgente una sotto-banda"], ["Nel tempo", "tutte le sorgenti trasmettono sempre, insieme", true], ["Esempi", "radio FM, TV, ADSL (voce e dati), WDM in fibra"], ["Assegnazione", "fissa: deterministica"]]),
      text: "Nella **multiplazione di frequenza** (FDM) la banda del canale è divisa in **sotto-bande**, una per sorgente. Ogni sorgente trasmette **sempre**, nella sua banda: le sorgenti usano lo stesso canale fisico **contemporaneamente**.|È così che stanno insieme le stazioni radio nello stesso etere, la voce e i dati sull'ADSL, le lunghezze d'onda in fibra (WDM).|Se la domanda dice **contemporanea**, la risposta è la frequenza. Non esiste una \"multiplazione di circuito\": circuito e circuito virtuale sono **commutazione**." }),
    st({ sl: "TDM", title: "Multiplazione di tempo (TDM): slot fissi, anche se vuoti", moves: D, pn: { k: "tdm", idle: [4, 5, 7], lines: ["Chi tace lascia il suo slot vuoto: nessuno lo usa", "Deterministica: risorse assegnate in anticipo"] },
      tb: tab("TDM (Time Division Multiplexing)", [["Risorsa divisa", "il tempo: trame divise in slot"], ["Assegnazione", "fissa: lo slot k di ogni trama è sempre della stessa sorgente", true], ["Pregio", "velocità costante e ritardo fisso: ideale per la voce"], ["Difetto", "slot sprecati quando la sorgente non ha dati"], ["Dove", "telefonia classica a commutazione di circuito"]]),
      text: "Nella **multiplazione di tempo** (TDM) il tempo è diviso in **trame**, ogni trama in **slot**, e lo slot k è **sempre** della stessa sorgente. Le sorgenti si alternano a turno, a piena velocità.|Le due (FDM e TDM) sono **deterministiche**: le risorse sono **assegnate in anticipo**, che servano o no. Ogni sorgente ha un **canale a velocità costante**, ottimo per la telefonia.|Il difetto si vede nel disegno: se S2 o S3 non hanno niente da dire, i loro slot passano **vuoti**." }),
    st({ sl: "statistica", title: "Multiplazione statistica: nessuna assegnazione fissa", moves: D, pn: { k: "stat", lines: ["Nessuno slot riservato: si trasmette su richiesta", "Statistica = risorse condivise in base al bisogno istantaneo"] },
      tb: tab("Multiplazione statistica", [["Assegnazione", "nessuna predeterminata: il canale va a chi ha dati adesso", true], ["Scommessa", "le sorgenti non trasmettono tutte insieme"], ["Se trasmettono insieme", "i pacchetti aspettano in coda (buffer): ritardo, o perdita se il buffer è pieno"], ["Risorse condivise", "canale, ma anche memoria (buffer) dei nodi"], ["Non è", "una scelta casuale fra frequenza e tempo"]]),
      text: "Nella **multiplazione statistica** non c'è **nessuna assegnazione predeterminata** delle risorse: il canale (e la memoria dei nodi) è condiviso e lo usa **chi ne ha bisogno in quel momento**.|Si scommette che le sorgenti, a raffica, **non trasmettano tutte insieme**. Quando capita, i pacchetti aspettano in un **buffer**: nel disegno, i numeri rosa sono gli slot di attesa. Nessuno slot va sprecato se c'è qualcosa da mandare.|\"Statistica\" non vuol dire scelta casuale tra frequenza e tempo, né bande proporzionali alla velocità: vuol dire **nessuna prenotazione**." }),
    st({ sl: "dove si usa", title: "Dove si usa: reti a pacchetto, datagram e circuito virtuale", pn: { k: "dove", lines: ["Statistica: datagram E circuito virtuale", "Telefonia a circuito: deterministica, non statistica"] },
      tb: tab("Tipo di rete e multiplazione", [["Commutazione di circuito", "deterministica: canale a velocità costante"], ["Pacchetto a circuito virtuale", "statistica (rete orientata alla connessione)", true], ["Pacchetto datagram", "statistica (rete connectionless)", true], ["Limite \"solo connectionless\"", "falso"], ["Limite \"solo orientate alla connessione\"", "falso"]]),
      text: "La multiplazione statistica è il cuore della **commutazione di pacchetto**, in **entrambe** le sue forme: **datagram** (connectionless, come IP) e **circuito virtuale** (orientata alla connessione, come Frame Relay o ATM). I pacchetti di flussi diversi si mettono in coda sullo stesso link d'uscita.|La **rete telefonica** classica invece usa la **commutazione di circuito** con multiplazione **deterministica**: ogni chiamata ha il suo canale a velocità costante.|Quindi le opzioni con \"solamente\" (solo connectionless, solo orientate alla connessione) sono false." }),
    st({ sl: "accesso multiplo", title: "Accesso multiplo: l'uplink della rete cellulare", moves: [{ p: ["T", "R"], c: "data" }], pn: { k: "cell", up: 1, lines: ["Ogni telefono non sa quando trasmettono gli altri", "Terminali → stazione base: accesso multiplo"] },
      tb: tab("Accesso multiplo", [["Trasmettitori", "tanti, distribuiti nello spazio", true], ["Canale", "uno solo, condiviso verso lo stesso ricevitore"], ["Problema", "nessuno vede le code degli altri: rischio di collisioni"], ["Soluzione", "un protocollo MAC: ALOHA, CSMA/CD, CSMA/CA, oppure slot assegnati dalla stazione base"]]),
      text: "Nell'**accesso multiplo** i trasmettitori sono **tanti** e stanno in **punti diversi**: per esempio i **telefoni che trasmettono verso la stazione base** (uplink). Usano lo stesso canale e nessuno sa cosa stanno per fare gli altri.|Per questo serve un **protocollo di accesso al mezzo** (MAC): ALOHA, CSMA/CD in Ethernet su bus, CSMA/CA nel Wi-Fi, oppure risorse assegnate a richiesta dalla stazione base.|Gli ALOHA e i CSMA li trovi animati nella scena \"Accesso multiplo: ALOHA e CSMA\"." }),
    st({ sl: "cosa non lo è", title: "Cosa NON è accesso multiplo: un trasmettitore solo", pn: { k: "cell", up: 0, lines: ["Downlink, satellite TV, switch su una porta: uno trasmette", "Un solo trasmettitore → non è accesso multiplo"] },
      tb: tab("Un solo trasmettitore", [["Stazione base → terminali", "downlink: trasmette solo lei, verso tutti"], ["Satellite che diffonde la TV", "un trasmettitore, tanti ricevitori"], ["Switch sulla porta di uscita", "è l'unico a trasmettere su quel link: multiplazione", true], ["Centrale telefonica", "commuta le chiamate: è commutazione"]]),
      text: "Il verso conta. La **stazione base che trasmette ai terminali** (downlink) è **un solo trasmettitore**: decide lei come dividere il canale, quindi è multiplazione e diffusione, non accesso multiplo. Lo stesso vale per un **satellite che diffonde la TV**.|Uno **switch** che trasmette pacchetti su una sua **interfaccia di uscita** è l'**unico trasmettitore** su quel link: mette in coda i pacchetti di flussi diversi, cioè fa **multiplazione** (statistica).|La **centrale telefonica** commuta le chiamate: è **commutazione**.|Nella domanda \"quale NON è accesso multiplo\", cerca l'unico caso con un trasmettitore solo." }),
    st({ at: "R", sl: "prova tu", title: "Prova tu: accesso multiplo o no?", pn: { k: "ex", lines: ["Tanti trasmettitori sparsi → accesso multiplo", "Uno solo → multiplazione, diffusione o commutazione"] }, sx: "Scegli per ogni esempio qui sotto.", ui: MUXQ,
      tb: tab("Da ricordare", [["FDM", "contemporanea, bande diverse"], ["TDM", "a turno, slot fissi"], ["Statistica", "nessuna assegnazione predeterminata, uso secondo il bisogno", true], ["Statistica si usa", "datagram e circuito virtuale"], ["Accesso multiplo", "tanti trasmettitori distribuiti, un canale", true]]),
      text: "Riassunto. **FDM**: tutti insieme, ognuno nella sua banda. **TDM**: a turno, slot fissi anche se vuoti. **Statistica**: nessuna prenotazione, il canale va a chi ha dati, con code; si usa nelle reti a pacchetto, datagram e a circuito virtuale.|**Accesso multiplo**: tanti trasmettitori in punti diversi sullo stesso canale (uplink cellulare, Wi-Fi verso l'AP, ALOHA, Ethernet su bus).|Ora prova: per ogni esempio scegli se è accesso multiplo." })
  ];
  return { id: "mux", title: "Multiplazione e accesso multiplo", tag: "T1 · condivisione del canale", sub: "FDM, TDM e multiplazione statistica; accesso multiplo e cosa non lo è (uplink e downlink, switch, satellite).",
    nodes, links, steps, lanes: ["T", "R"], topo: true, panel: s2 => muxPanel(s2.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
