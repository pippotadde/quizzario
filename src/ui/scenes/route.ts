import type { PanelData, SceneDef, Step, StepTable, Frame } from "./types";

/* ===== Scena 10 · Instradamento: link state, distance vector, BGP (fase 4, blocco 5) ===== */
export function routePanel(pn: PanelData | undefined) {
  if (!pn) return "";
  const P: Record<string, number[]> = { A: [36, 112], B: [136, 50], C: [136, 178], D: [250, 50], E: [250, 178] };
  const L = [["A", "B", 2], ["A", "C", 5], ["B", "C", 1], ["B", "D", 4], ["C", "E", 3], ["D", "E", 1]];
  const T = (x: number, y: number, t: string, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${t}</text>`;
  const key = (a: string|number, b: string|number) => [a, b].sort().join("");
  const cost = Object.assign({}, ...L.map(([a, b, c]) => ({ [key(a, b)]: c })), pn.cost || {});
  const path = new Set((pn.path || []).slice(1).map((v: string|number, k: string|number) => key(pn.path[k], v)));
  let s = "";
  if (pn.as) s += `<rect x="6" y="14" width="168" height="222" rx="12" fill="none" stroke="#62a8ff" stroke-dasharray="5 4"/><rect x="204" y="14" width="96" height="222" rx="12" fill="none" stroke="#ffb454" stroke-dasharray="5 4"/>` +
    T(14, 230, "AS 1 · dentro: OSPF", "fill:#62a8ff;font-weight:700") + T(212, 230, "AS 2 · dentro: RIP", "fill:#ffb454;font-weight:700") + T(193, 40, "BGP", "fill:#f7d154;font-weight:700", "middle") + T(193, 170, "BGP", "fill:#f7d154;font-weight:700", "middle");
  for (const [a, b] of L) { const [x1, y1] = P[a], [x2, y2] = P[b], k = key(a, b), dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
    if (path.has(k)) s += `<line x1="${x1 + ux * 24}" y1="${y1 + uy * 24}" x2="${x2 - ux * 24}" y2="${y2 - uy * 24}" stroke="#4fe0a8" stroke-width="4" stroke-linecap="round" opacity=".85"/>`;
    const mx = (x1 + x2) / 2 - uy * 11, my = (y1 + y2) / 2 + ux * 11, ch = pn.cost && pn.cost[k] !== undefined;
    s += `<rect x="${mx - 10}" y="${my - 9}" width="20" height="15" rx="4" fill="${ch ? "#3d2a10" : "#0e1730"}" stroke="${ch ? "#ffb454" : "#2a3e6e"}"/>` + T(mx, my + 2.5, String(cost[k]), `font-size:10px;font-weight:700;fill:${ch ? "#ffb454" : "var(--st-ink)"}`, "middle"); }
  for (const [n, t] of Object.entries<string>(pn.dist || {})) { const [x, y] = P[n]; s += `<rect x="${x + 16}" y="${y - 30}" width="${t.length * 5.6 + 8}" height="14" rx="4" fill="#173f30" stroke="#4fe0a8"/>` + T(x + 20, y - 20, t, "font-size:9px;fill:#4fe0a8"); }
  (pn.lines || []).forEach((l: string, k: number) => s += T(10, 256 + k * 15, l, k === pn.lines.length - 1 ? "fill:#4fe0a8;font-weight:700" : ""));
  return s;
}
export const route: SceneDef = (() => {
  const nodes = [{ id: "A", name: "A", sub: "", x: 36, y: 112, icon: "router" }, { id: "B", name: "B", sub: "", x: 136, y: 50, icon: "router" }, { id: "C", name: "C", sub: "", x: 136, y: 178, icon: "router" },
    { id: "D", name: "D", sub: "", x: 250, y: 50, icon: "router" }, { id: "E", name: "E", sub: "", x: 250, y: 178, icon: "router" }];
  const links = [["A", "B"], ["A", "C"], ["B", "C"], ["B", "D"], ["C", "E"], ["D", "E"]].map(([a, b]) => ({ id: a + "-" + b, a, b }));
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const FR = (from: string, to: string, c: string, t: string, proto: string, info: string): Frame => ({ from, to, c, t, src: from, dst: to, proto, info });
  const lsa = [{ k: "LSA", L: 3, b: 14, name: "Annuncio link state (LSA)", sum: "lo stato dei link di A, inviato a tutta la rete", f: [["orig", "Chi lo genera", "A"], ["l1", "Link verso B", "costo 2"], ["l2", "Link verso C", "costo 5"], ["dest", "A chi va", "a tutti i nodi (flooding)"]] }];
  const dv = [{ k: "DV", L: 3, b: 14, name: "Vettore delle distanze di B", sum: "B dice ai vicini quanto dista da ogni destinazione", f: [["A", "Verso A", "2"], ["C", "Verso C", "1"], ["D", "Verso D", "4"], ["E", "Verso E", "4 (via C)"], ["dest", "A chi va", "solo ai vicini A, C, D"]] }];
  const RTA = [["verso B", "prossimo salto B, costo 2"], ["verso C", "prossimo salto B, costo 3"], ["verso D", "prossimo salto B, costo 6"], ["verso E", "prossimo salto B, costo 6", true]];
  const PATH = ["A", "B", "C", "E"];
  const steps: Step[] = [
    { at: "A", sl: "metrica", title: "La metrica: un costo per ogni link", pkt: [], sx: "Nessun pacchetto: prima i costi dei link.",
      pn: { lines: ["Il numero su ogni link è il suo costo (metrica)", "Costo di un cammino = somma dei costi dei suoi link", "Si sceglie il cammino a costo minimo"] },
      tb: tab("Metrica (costo)", [["Cos'è", "il peso di un link nella scelta del cammino", true], ["Esempi", "1 per tutti (conta i salti), ritardo, inverso della capacità, carico"], ["Non è", "la complessità dell'algoritmo né una probabilità"]]),
      text: "Ogni link ha un **costo** (la **metrica**): è il **peso** che quel link ha nella **scelta del cammino**. Può valere 1 per tutti (conta i salti), oppure dipendere da ritardo, capacità o carico.|Il costo di un cammino è la **somma** dei costi dei suoi link. L'algoritmo di instradamento cerca il cammino a **costo minimo**: da A a E ci sono A-B-C-E (2+1+3 = 6), A-B-D-E (2+4+1 = 7), A-C-E (5+3 = 8)." },
    { at: "A", sl: "protocollo di routing", title: "Protocollo di routing: scambiare informazioni per fare le tabelle", pkt: [{ k: "RT", L: 3, b: 14, name: "Messaggio di routing", sum: "informazioni sullo stato della rete", f: [["cosa", "Contenuto", "costi dei link o distanze"], ["scopo", "A cosa serve", "costruire le tabelle di instradamento"]] }],
      moves: [{ p: ["A", "B"], c: "rt" }, { p: ["A", "C"], c: "rt" }], fr: FR("A", "B", "rt", "0,000", "Routing", "A scambia informazioni sulla rete con i vicini"), pn: { lines: ["Routing: i nodi si scambiano info sulla rete", "e costruiscono le tabelle (lavoro di sfondo)", "Forwarding: usare la tabella per ogni pacchetto"] },
      tb: tab("Due cose diverse", [["Protocollo di routing", "scambia informazioni sullo stato della rete per costruire le tabelle", true], ["Forwarding (inoltro)", "per ogni pacchetto: guarda la tabella e scegli la porta d'uscita"]]),
      text: "Un **protocollo di instradamento** (OSPF, RIP, BGP) fa **scambiare ai nodi informazioni sullo stato della rete** (link, costi, distanze) per **costruire le tabelle di instradamento**.|Non è lui a spostare i singoli pacchetti: quello è l'**inoltro** (forwarding), che per ogni pacchetto legge la tabella già pronta e sceglie la porta d'uscita. Le tabelle servono anche nella commutazione di pacchetto, non solo in quella di circuito.|Ci sono due famiglie di algoritmi: **link state** e **distance vector**." },
    { at: "A", sl: "LS: flooding", title: "Link state: ognuno annuncia i propri link a tutti", pkt: lsa,
      moves: [{ p: ["A", "B", "D"], c: "rt" }, { p: ["A", "C", "E"], c: "rt" }], fr: FR("A", "E", "rt", "0,010", "LSA", "LSA di A inondato a tutta la rete"), pn: { lines: ["A dice a TUTTI: «ho B a costo 2 e C a costo 5»", "Lo fanno tutti i nodi, ognuno con i suoi link", "Risultato: ogni nodo ha la mappa completa"] },
      tb: tab("Link state", [["Cosa manda ogni nodo", "il costo dei link verso i suoi vicini", true], ["A chi", "a tutti i nodi della rete (flooding)", true], ["Cosa NON manda", "la sua tabella di routing"]]),
      text: "Nel **link state** ogni nodo comunica **a tutti i nodi della rete** (per **inondazione**, flooding) l'informazione sul **costo dei link verso i suoi vicini**. A dice: «ho un link verso B di costo 2 e uno verso C di costo 5».|Facendolo tutti, ogni nodo riceve i pezzi di tutti e ricostruisce la **mappa completa** della rete.|Attenzione alle trappole: nessuno distribuisce la propria **tabella** (né ai vicini né a tutti); e mandare ai **soli vicini** le distanze verso ogni destinazione è il **distance vector**." },
    { at: "A", sl: "LS: Dijkstra", title: "Link state: ognuno calcola da solo i cammini minimi", pkt: [], sx: "Calcolo dentro A con l'algoritmo di Dijkstra: nessun pacchetto.",
      pn: { path: PATH, dist: { B: "2", C: "3 via B", D: "6 via B", E: "6 via B, C" }, lines: ["Dijkstra: B 2, poi C 3 (via B), poi D 6 ed E 6", "A-C diretto costa 5: passare da B (2+1) conviene", "Cammino minimo A → E: A-B-C-E, costo 6"] },
      tb: tab("Dijkstra da A, nell'ordine", [["B", "2 (diretto)"], ["C", "3 = 2 + 1 via B (meglio del diretto, 5)"], ["D", "6 = 2 + 4 via B"], ["E", "6 = 3 + 3 via C", true]]),
      text: "Con la mappa completa, A esegue **Dijkstra**: parte da sé e fissa a ogni giro il nodo più vicino non ancora fissato.|B a 2; poi C a **3** passando da B (il link diretto costa 5); poi D a 6 via B ed E a 6 via C. Il cammino minimo verso E è **A-B-C-E**, costo 6.|Ogni nodo fa lo stesso calcolo sulla stessa mappa, ciascuno partendo da sé." },
    { at: "A", sl: "LS: la tabella", title: "Poi si compila la tabella: solo il prossimo salto", pkt: [{ k: "IP", L: 3, b: 20, name: "Datagram verso E", sum: "A lo inoltra a B, il prossimo salto", f: [["dst", "Destinazione", "rete di E"], ["nh", "Prossimo salto scelto da A", "B"]] }],
      moves: [{ p: ["A", "B"], c: "data" }], fr: FR("A", "B", "data", "0,050", "IP", "Datagram per E inoltrato a B (prossimo salto)"), pn: { path: PATH, lines: ["A conosce tutto il cammino A-B-C-E…", "…ma in tabella scrive solo «verso E → B»", "Ogni router decide solo il passo successivo"] },
      tb: tab("Tabella di instradamento di A", RTA),
      text: "Solo **dopo** aver trovato i cammini minimi, A **compila la tabella**: la tabella è il **risultato** di Dijkstra, non serve per calcolarlo.|E nella tabella non c'è il cammino intero: per ogni destinazione c'è solo il **prossimo salto** (next hop) e il costo. Verso E: «manda a B». Poi B deciderà il suo passo, e così via.|È così anche in **Internet**: le tabelle di instradamento indicano solo il **prossimo router**, non la sequenza di router o di AS." },
    { at: "B", sl: "DV: vettore ai vicini", title: "Distance vector: distanze verso tutti, ma solo ai vicini", pkt: dv,
      moves: [{ p: ["B", "A"], c: "rt" }, { p: ["B", "C"], c: "rt" }, { p: ["B", "D"], c: "rt" }], fr: FR("B", "A", "rt", "0,000", "DV", "B manda il suo vettore delle distanze ai vicini"),
      pn: { dist: { B: "A2 C1 D4 E4" }, lines: ["B dice ai vicini: «io arrivo ad A con 2, C 1, D 4, E 4»", "A somma il costo del link verso B: E = 2 + 4 = 6", "Nessuno conosce la mappa: solo le distanze dei vicini"] },
      tb: tab("Distance vector", [["Cosa manda ogni nodo", "costo (e direzione) verso ogni destinazione", true], ["A chi", "solo ai nodi adiacenti", true], ["Cosa calcola chi riceve", "costo del link + distanza del vicino (Bellman-Ford)"]]),
      text: "Nel **distance vector** (come RIP) ogni nodo comunica **ai soli vicini** il suo **vettore delle distanze**: quanto costa, secondo lui, arrivare a **ogni destinazione**.|A riceve da B «E a 4» e da C «E a 3». Somma il costo del link: via B 2 + 4 = **6**, via C 5 + 3 = 8. Sceglie B. È l'algoritmo di **Bellman-Ford**, distribuito: nessun nodo conosce la topologia intera." },
    { at: "A", sl: "stesso percorso", title: "Link state o distance vector: stesso percorso ottimo", pkt: [], sx: "Confronto delle tabelle: nessun pacchetto.",
      pn: { path: PATH, lines: ["LS (Dijkstra) e DV (Bellman-Ford), a convergenza:", "stessi costi → stesso cammino minimo A-B-C-E", "Cambia come ci arrivano, non il risultato"] },
      tb: tab("Tabella di A con DV", RTA),
      text: "A convergenza la tabella che A ottiene col distance vector è **identica** a quella del link state: verso E, prossimo salto B, costo 6.|Data la topologia e i costi, il **percorso ottimo** è un fatto della rete: è lo **stesso** con link state o distance vector, e non dipende da quale nodo esegue l'algoritmo.|Cambia invece se la rete cambia: se un link diventa **indisponibile** o se un **costo cambia**, il cammino minimo può essere un altro (lo vediamo ora)." },
    { at: "C", sl: "costi dinamici", title: "Costo dinamico: il carico cambia il percorso", pkt: [], sx: "Il costo di C–E è salito per il carico: nessun pacchetto nuovo.",
      pn: { cost: { CE: 6 }, path: ["A", "B", "D", "E"], lines: ["C–E è carico: il suo costo sale da 3 a 6", "A-B-C-E ora costa 9, A-B-D-E costa 7", "Il percorso scelto cambia: ora passa da D"] },
      tb: tab("Costo statico o dinamico", [["Statico (es. 1 per tutti)", "percorsi stabili"], ["Dinamico (es. carico)", "segue il traffico, ma i percorsi cambiano spesso", true]]),
      text: "Se il costo di un link è **dinamico**, per esempio pari al suo **carico**, il cammino minimo segue lo stato della rete. Qui C–E si riempie e il suo costo passa da 3 a **6**.|A-B-C-E ora costa 2 + 1 + 6 = 9, mentre A-B-D-E costa 7: il percorso scelto da A verso E **cambia** e passa da D." },
    { at: "D", sl: "oscillazioni", title: "…e il percorso può oscillare", pkt: [], sx: "Il traffico si è spostato su D: nessun pacchetto nuovo.",
      pn: { cost: { BD: 7, CE: 3 }, path: PATH, lines: ["Tutto il traffico va su B-D-E: ora è carico lui", "B–D sale a 7, C–E scarica torna a 3", "Si torna su C: il percorso oscilla avanti e indietro"] },
      tb: tab("Effetto dei costi dinamici", [["Modifiche del percorso", "frequenti", true], ["Oscillazioni", "possibili, non evitate"], ["Rimedi", "costi più stabili, medie nel tempo"]]),
      text: "Ma ora **tutto** il traffico passa da B-D-E: quel percorso si carica e il suo costo sale, mentre C–E si svuota e torna a 3. Al prossimo calcolo si torna su C… e così via.|Quindi un costo dinamico **può causare frequenti modifiche del percorso** e **oscillazioni**: non le evita e non riduce le variazioni. Con costi statici, invece, il percorso cambia solo se cambia la rete." },
    { at: "B", sl: "tra AS: BGP", title: "Dentro un AS e tra AS: OSPF, RIP e BGP", pkt: [{ k: "BGP", L: 7, b: 14, name: "Annuncio BGP", sum: "AS 1 annuncia ad AS 2 le reti che sa raggiungere", f: [["reti", "Reti raggiungibili", "quelle di AS 1"], ["path", "Percorso di AS", "AS 1"], ["tra", "Tra chi", "router di confine di AS diversi"]] }],
      moves: [{ p: ["B", "D"], c: "rt" }, { p: ["C", "E"], c: "rt" }], fr: FR("B", "D", "rt", "0,000", "BGP", "Router di confine: AS 1 annuncia le sue reti ad AS 2"), pn: { as: true, lines: ["Dentro un AS: OSPF (link state) o RIP (distance vector)", "Tra AS diversi: BGP"] },
      tb: tab("Protocolli di routing", [["OSPF", "link state, dentro un AS"], ["RIP", "distance vector, dentro un AS"], ["BGP", "tra AS (Autonomous System)", true]]),
      text: "Internet è divisa in **Autonomous System** (AS): reti gestite ciascuna da un'unica organizzazione. **Dentro** un AS si usa un protocollo interno, come **OSPF** (link state) o **RIP** (distance vector).|**Tra** AS diversi i router di confine usano **BGP** (Border Gateway Protocol): si annunciano quali reti sanno raggiungere e attraverso quali AS. Qui B–D e C–E collegano AS 1 e AS 2." }
  ];
  return { id: "route", title: "Instradamento: link state e distance vector", tag: "T6 · routing", sub: "Metrica, protocollo di routing e inoltro, link state con flooding e Dijkstra, tabella col prossimo salto, distance vector, costi dinamici e oscillazioni, BGP tra AS.",
    nodes, links, steps, lanes: ["A", "B", "C", "D", "E"], topo: true, panel: st => routePanel(st.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
