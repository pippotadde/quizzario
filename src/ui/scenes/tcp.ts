import type { SceneDef, Step, Header, Frame } from "./types";

/* ===== Scena 4 · TCP: connessione, ACK, finestra di congestione ===== */
export const tcp: SceneDef = {
  id: "tcp", title: "TCP: connessione e congestione", tag: "T7 · TCP", sub: "Handshake a tre vie, numeri di sequenza e ACK sui byte, ACK duplicati, fast retransmit, chiusura. Poi la cwnd: slow start, congestion avoidance, 3 ACK duplicati, timeout.",
  vars: [["v", "Vista", [["conn", "Connessione e ACK"], ["cw", "Finestra di congestione"]]]],
  def: { v: "conn" },
  build(o) {
    const nodes = [{ id: "A", name: "Client A", short: "A", sub: "porta 50123", x: 60, y: 54, icon: "pc" },
      { id: "B", name: "Server B", short: "B", sub: "porta 80", x: 300, y: 54, icon: "server" }];
    const links = [{ id: "A-B", a: "A", b: "B" }];
    const sniff = [{ id: "rx", label: "Cosa arriva", test: (fr: Frame) => !fr.lost }, { id: "all", label: "Tutto, anche i persi", test: () => true }];
    const tcpH = (fromA: number, seq: number, ack: string|number, flags: string, win: string): Header => ({ k: "TCP", L: 4, b: 20, name: "TCP", sum: `[${flags}] Seq ${seq}${ack ? ", Ack " + ack : ""}`,
      f: [["sp", "Porta sorgente", fromA ? "50123" : "80"], ["dp", "Porta destinazione", fromA ? "80" : "50123"], ["seq", "Sequence number", String(seq)], ["ack", "Acknowledgment number", ack ? String(ack) : "— (flag ACK spento)"], ["flags", "Flag", flags], ["win", "Window (rwnd)", win]] });
    const dati = (seq: number, len: number): Header => ({ k: "Dati", L: 7, b: 30, name: "Dati dell'applicazione", sum: `${len} byte, dal byte ${seq} al ${seq + len - 1}`, f: [["len", "Lunghezza", `${len} byte (al massimo MSS)`], ["rng", "Byte trasportati", `${seq}–${seq + len - 1}`]] });
    let t = 0; const T = () => (t += 0.04 + (t * 13 % 0.03)).toFixed(3).replace(".", ",");
    const steps: Step[] = [];
    if (o.v === "conn") {
      const SEG: [number, number][] = [[1001, 500], [1501, 500], [2001, 500], [2501, 500], [3001, 300]];
      let base = 0, exp = 0; const sent = new Set<number>(), del = new Set<number>(), buf = new Set<number>();
      const win = () => ({
        tx: SEG.map(([s, l], k) => ({ l: String(s), s: k < base ? "ack" : sent.has(k) ? "sent" : "ok", ix: l + " B" })),
        rx: SEG.map(([s, l], k) => ({ l: String(s), s: del.has(k) ? "del" : buf.has(k) ? "buf" : k >= exp ? "win" : "out", ix: l + " B" })),
        txw: [base, SEG.length - 1], rxw: [exp, SEG.length - 1] });
      const nxt = () => exp < SEG.length ? SEG[exp][0] : 3301;
      const tb = () => [{ id: "tx", t: "Client A (trasmette)", r: [["Byte più vecchio senza ACK", base < SEG.length ? String(SEG[base][0]) : "—"], ["Segmenti in volo", [...sent].filter(k => k >= base).map(k => SEG[k][0]).join(", ") || "—"]] },
        { id: "rx", t: "Server B (riceve)", r: [["Prossimo byte atteso", String(nxt())], ["In buffer (fuori ordine)", [...buf].sort().map(k => SEG[k][0]).join(", ") || "—"]] }];
      const S = (st: Step) => { st.win = win(); st.tb = tb(); steps.push(st); };
      const M = (fromA: number, c: string, info: string, lost?: number|undefined) => ({ moves: [{ p: fromA ? ["A", "B"] : ["B", "A"], c, lost: !!lost }], fr: { from: fromA ? "A" : "B", to: fromA ? "B" : "A", c, lost: !!lost, t: T(), src: fromA ? "A:50123" : "B:80", dst: fromA ? "B:80" : "A:50123", proto: "TCP", info: info + (lost ? " · PERSO" : "") } });
      S({ at: "A", sl: "regole", title: "TCP: affidabile e orientato alla connessione", pkt: [],
        text: "TCP lavora solo **negli host**, da estremo a estremo: i router non lo vedono e la scelta del percorso è compito di IP.|Il servizio è **orientato alla connessione** (prima si apre la connessione, poi si mandano i dati) e **affidabile**: ACK, timer e ritrasmissioni garantiscono che i byte arrivino tutti, una volta sola e in ordine. Le porte fanno multiplazione verso i processi.|TCP numera i **byte**, non i segmenti. A deve mandare a B 2300 byte, in 5 segmenti." });
      S({ ...M(1, "tcp", "[SYN] Seq=1000"), at: "A", sl: "SYN", title: "1/3 · A apre: SYN", pkt: [tcpH(1, 1000, 0, "SYN", "64240")],
        text: "A sceglie un numero di sequenza iniziale (qui 1000) e manda un segmento con il flag **SYN** e senza dati. Il SYN «consuma» un numero: il primo byte di dati di A sarà il 1001." });
      S({ ...M(0, "tcp", "[SYN, ACK] Seq=5000 Ack=1001"), at: "B", sl: "SYN-ACK", title: "2/3 · B risponde: SYN-ACK", pkt: [tcpH(0, 5000, 1001, "SYN, ACK", "65535")],
        text: "B accetta: flag **SYN e ACK**. Sceglie il suo numero iniziale (5000) e con **Ack 1001** dice «ho il tuo SYN, aspetto il byte 1001». Ogni direzione ha la sua numerazione." });
      S({ ...M(1, "ack", "[ACK] Seq=1001 Ack=5001"), at: "A", sl: "ACK", title: "3/3 · A conferma: connessione aperta", pkt: [tcpH(1, 1001, 5001, "ACK", "64240")],
        text: "A conferma il SYN di B con **Ack 5001**. È l'**handshake a tre vie**: SYN, SYN-ACK, ACK. Solo ora la connessione è aperta e si possono mandare i dati. Durante l'apertura si annuncia anche l'MSS, la dimensione massima dei dati in un segmento." });
      sent.add(0); del.add(0); exp = 1;
      S({ ...M(1, "data", "Seq=1001 Len=500"), at: "A", sl: "Seq 1001 · 500 B", title: "Primo segmento: Seq 1001", pkt: [tcpH(1, 1001, 5001, "PSH, ACK", "64240"), dati(1001, 500)],
        text: "Il **Sequence number** è la **posizione del primo byte** del segmento nel flusso: 1001. Il segmento porta i byte 1001–1500.|La lunghezza dei segmenti è **variabile** (dipende da quanti dati ci sono, fino all'MSS) e non dipende dalla congestione: la congestione cambia quanti segmenti si mandano, non quanto sono grandi.|B lo riceve in ordine e lo consegna all'applicazione." });
      base = 1;
      S({ ...M(0, "ack", "[ACK] Ack=1501 Win=63740"), at: "B", sl: "ACK 1501", title: "B conferma: Ack 1501", pkt: [tcpH(0, 5001, 1501, "ACK", "63740 byte liberi")],
        text: "L'**Acknowledgment number** di un segmento da B ad A è il **prossimo byte che B si aspetta da A**: 1501. Vuol dire «ho tutto fino al 1500». Gli ACK sono **cumulativi**.|Nel campo **Window (rwnd)** B dice quanto spazio ha nel buffer: è il **controllo di flusso**, fatto solo da TCP con questo campo dell'intestazione. A non può avere in volo più byte di così." });
      sent.add(1);
      S({ ...M(1, "data", "Seq=1501 Len=500", 1), at: "A", sl: "Seq 1501 perso", title: "Il segmento 1501 si perde", pkt: [tcpH(1, 1501, 5001, "PSH, ACK", "64240"), dati(1501, 500)],
        text: "Il segmento con i byte 1501–2000 si perde nella rete. A non lo sa e, visto che la finestra lo permette, continua a trasmettere." });
      sent.add(2); buf.add(2);
      S({ ...M(1, "data", "Seq=2001 Len=500"), at: "B", sl: "Seq 2001 fuori ordine", title: "Arriva il 2001: fuori sequenza", pkt: [tcpH(1, 2001, 5001, "PSH, ACK", "64240"), dati(2001, 500)],
        text: "B aspettava il byte 1501 e arriva un segmento che parte dal 2001: è **fuori sequenza**. B **non lo consegna** all'applicazione (i byte vanno consegnati in ordine) e lo tiene in buffer." });
      S({ ...M(0, "ack", "[ACK] Ack=1501 · duplicato 1"), at: "B", sl: "ACK 1501 dup", title: "B risponde ancora Ack 1501", pkt: [tcpH(0, 5001, 1501, "ACK", "63240 byte liberi")],
        text: "Per un segmento fuori sequenza B manda subito un ACK con il **prossimo byte atteso**, ancora 1501. Per A è un **ACK duplicato**: qualcosa manca." });
      sent.add(3); buf.add(3);
      S({ ...M(1, "data", "Seq=2501 Len=500"), at: "B", sl: "Seq 2501 in buffer", title: "Arriva il 2501: in buffer", pkt: [tcpH(1, 2501, 5001, "PSH, ACK", "64240"), dati(2501, 500)],
        text: "Ancora fuori sequenza: in buffer." });
      S({ ...M(0, "ack", "[ACK] Ack=1501 · duplicato 2"), at: "B", sl: "ACK 1501 dup", title: "Secondo ACK duplicato", pkt: [tcpH(0, 5001, 1501, "ACK", "62740 byte liberi")], text: "Ack 1501 di nuovo." });
      sent.add(4); buf.add(4);
      S({ ...M(1, "data", "Seq=3001 Len=300"), at: "B", sl: "Seq 3001 · 300 B", title: "Arriva il 3001, più corto", pkt: [tcpH(1, 3001, 5001, "PSH, ACK", "64240"), dati(3001, 300)],
        text: "L'ultimo segmento porta solo 300 byte: i segmenti TCP non hanno dimensione fissa. In buffer anche lui." });
      S({ ...M(0, "ack", "[ACK] Ack=1501 · duplicato 3"), at: "B", sl: "ACK 1501 dup", title: "Terzo ACK duplicato", pkt: [tcpH(0, 5001, 1501, "ACK", "62440 byte liberi")], text: "Ack 1501 per la terza volta di fila." });
      S({ at: "A", sl: "fast retransmit", title: "3 ACK duplicati: fast retransmit", pkt: [],
        text: "Con **3 ACK duplicati** A capisce che si è perso il segmento che parte dal 1501 e lo ritrasmette subito, **senza aspettare il timeout** (fast retransmit). Ritrasmette **solo il segmento più vecchio in attesa di conferma**, non tutti.|Anche quando scade il **timeout** TCP ritrasmette **solo il segmento più vecchio** senza ACK, non tutta la finestra.|Questi due eventi fanno anche scattare il controllo di congestione: lo vedi nella vista «Finestra di congestione»." });
      del.add(1); del.add(2); del.add(3); del.add(4); buf.clear(); exp = 5;
      S({ ...M(1, "data", "Seq=1501 Len=500 · ritrasmesso"), at: "B", sl: "Seq 1501 di nuovo", title: "Il 1501 arriva: il buco si chiude", pkt: [tcpH(1, 1501, 5001, "PSH, ACK", "64240"), dati(1501, 500)],
        text: "Arriva il segmento mancante. B consegna all'applicazione **tutti i byte da 1501 a 3300**, in ordine (quelli dopo erano in buffer)." });
      base = 5;
      S({ ...M(0, "ack", "[ACK] Ack=3301"), at: "B", sl: "ACK 3301", title: "Un solo ACK conferma tutto: Ack 3301", pkt: [tcpH(0, 5001, 3301, "ACK", "64240 byte liberi")],
        text: "**Ack 3301** = «ho tutto fino al 3300, aspetto il 3301». Essendo cumulativo conferma in un colpo anche i segmenti 2001, 2501 e 3001. Il ricevitore TCP non manda un ACK per ogni segmento: un ACK conferma tutto ciò che viene prima." });
      S({ at: "A", sl: "timeout e RTT", title: "Quanto deve durare il timeout?", pkt: [],
        text: "TCP stima il **RTT** (andata e ritorno) e imposta il timeout poco sopra.|Se il timeout è **molto più corto del RTT**, scade prima che l'ACK possa tornare: A ritrasmette segmenti arrivati benissimo, cioè **ritrasmissioni non necessarie** (e B riceve duplicati, che scarta).|Se è troppo lungo, dopo una perdita si aspetta tanto prima di ritrasmettere." });
      S({ ...M(1, "tcp", "[FIN, ACK] Seq=3301 Ack=5001"), at: "A", sl: "FIN", title: "A ha finito: FIN", pkt: [tcpH(1, 3301, 5001, "FIN, ACK", "64240")],
        text: "A non ha più dati e chiude **la sua direzione** con il flag **FIN**. Come il SYN, il FIN consuma un numero di sequenza." });
      S({ ...M(0, "ack", "[ACK] Ack=3302"), at: "B", sl: "ACK 3302", title: "B conferma il FIN", pkt: [tcpH(0, 5001, 3302, "ACK", "64240")],
        text: "B conferma con Ack 3302. Da A a B non arriveranno più dati, ma B potrebbe ancora mandarne ad A: le due direzioni si chiudono **separatamente**." });
      S({ ...M(0, "tcp", "[FIN, ACK] Seq=5001 Ack=3302"), at: "B", sl: "FIN", title: "Anche B chiude: FIN", pkt: [tcpH(0, 5001, 3302, "FIN, ACK", "64240")], text: "B chiude la sua direzione con un FIN." });
      S({ ...M(1, "ack", "[ACK] Seq=3302 Ack=5002"), at: "A", sl: "ACK 5002", title: "A conferma: connessione chiusa", pkt: [tcpH(1, 3302, 5002, "ACK", "64240")], text: "A conferma il FIN di B. La connessione è chiusa in entrambe le direzioni." });
      S({ at: "A", sl: "TCP vs UDP", title: "Riassunto: TCP e UDP", pkt: [],
        text: "**TCP**: connessione (SYN, SYN-ACK, ACK), numeri di sequenza e ACK cumulativi sui byte, ritrasmissioni (timeout e 3 ACK duplicati), consegna in ordine, controllo di flusso (rwnd) e di congestione (cwnd).|**UDP**: aggiunge a IP solo le **porte** (multiplazione e demultiplazione) e un checksum. Niente connessione, niente ACK né ritrasmissioni, niente controllo di flusso o di congestione.|Quindi il livello trasporto di Internet è affidabile **solo se si usa TCP**." });
      return { nodes, links, steps, lanes: ["A", "B"], topo: true, arq: true, sniff, defSniff: "all" };
    }
    /* --- vista cwnd --- */
    nodes[0].name = "Trasmettitore TCP"; nodes[0].short = "Tx"; nodes[0].sub = "cwnd, ssthresh"; nodes[1].name = "Ricevitore"; nodes[1].short = "Rx"; nodes[1].sub = "rwnd = 20 MSS";
    nodes[0].id = "Tx"; nodes[1].id = "Rx"; links[0] = { id: "Tx-Rx", a: "Tx", b: "Rx" };
    const PTS: [number, string][] = [[1, "ss"], [2, "ss"], [4, "ss"], [8, "ca"], [9, "ca"], [10, "ca"], [11, "ca"], [12, "ca"], [6, "ca"], [7, "ca"], [8, "ca"], [1, "ss"], [2, "ss"], [4, "ss"], [5, "ca"]];
    const SSV = (k: number) => k < 8 ? 8 : k < 11 ? 6 : 4;
    let prev: string[][]|null = null;
    const tb = (k: number, fase: string) => { const cw = PTS[k - 1][0], ss = SSV(k - 1), r = [["cwnd (congestione)", cw + " MSS"], ["ssthresh (soglia)", ss + " MSS"], ["rwnd (annunciata dal ricevitore)", "20 MSS"], ["Finestra effettiva = min(cwnd, rwnd)", Math.min(cw, 20) + " MSS"], ["Fase", fase]];
      const out = r.map((x, j) => [x[0], x[1], !!prev && prev[j][1] !== x[1]]); prev = r; return [{ id: "cw", t: "Trasmettitore TCP", r: out }]; };
    const S = (st: Step, k: number, fase: string) => { st.k = k; st.tb = tb(k, fase); steps.push(st); };
    const MV = (c: string, info: string, lost?: number|undefined, back?: number|undefined) => ({ moves: [{ p: back ? ["Rx", "Tx"] : ["Tx", "Rx"], c, lost: !!lost }], fr: { from: back ? "Rx" : "Tx", to: back ? "Tx" : "Rx", c, lost: !!lost, t: T(), src: back ? "Rx" : "Tx", dst: back ? "Tx" : "Rx", proto: "TCP", info: info + (lost ? " · PERSO" : "") } });
    const seg = (n: number) => [{ k: "TCP", L: 4, b: 20, name: "Segmenti di questo RTT", sum: `${n} segment${n > 1 ? "i" : "o"} in volo, poi ${n} ACK`, f: [["n", "Segmenti inviati nel RTT", String(n)], ["win", "Window (rwnd) negli ACK", "20 MSS: il ricevitore non è il limite"]] }];
    const SS = "slow start", CA = "congestion avoidance";
    S({ at: "Tx", sl: "regole", title: "Due finestre, un minimo", pkt: [],
      text: "Il trasmettitore TCP può avere in volo al massimo **min(cwnd, rwnd)**.|**rwnd** la annuncia il ricevitore nell'intestazione: è il **controllo di flusso** (non intasare il ricevitore).|**cwnd** la decide il trasmettitore da solo guardando ACK, ACK duplicati e timeout: è il **controllo di congestione** (non intasare la rete). I router non mandano niente: TCP capisce la congestione dalle perdite.|All'inizio della connessione **cwnd = 1 MSS** (un segmento di dimensione massima). Non è negoziata con il ricevitore. Soglia iniziale ssthresh = 8 MSS." }, 1, SS);
    S({ ...MV("data", "RTT 1: 1 segmento → 1 ACK"), at: "Tx", sl: "RTT 1: 1 → 2", title: "Slow start: +1 per ogni ACK", pkt: seg(1),
      text: "In slow start la cwnd **cresce di 1 segmento per ogni ACK** ricevuto. Parte 1 segmento, torna 1 ACK: cwnd = 2.|Quindi a ogni ACK la finestra sale **al massimo di 1** (da 10 può diventare 11, mai 13 o 51)." }, 2, SS);
    S({ ...MV("data", "RTT 2: 2 segmenti → 2 ACK"), at: "Tx", sl: "RTT 2: 2 → 4", title: "Slow start: raddoppia a ogni RTT", pkt: seg(2),
      text: "Partono 2 segmenti, tornano 2 ACK, +1 per ciascuno: cwnd = 4. +1 per ACK vuol dire **×2 per RTT**: crescita **esponenziale**, cioè veloce. «Slow» si riferisce solo al punto di partenza basso." }, 3, SS);
    S({ ...MV("data", "RTT 3: 4 segmenti → 4 ACK"), at: "Tx", sl: "RTT 3: 4 → 8", title: "La cwnd arriva alla soglia", pkt: seg(4), text: "4 segmenti, 4 ACK: cwnd = 8, uguale a ssthresh." }, 4, SS);
    S({ at: "Tx", sl: "→ congestion avoidance", title: "cwnd = soglia: si cambia fase", pkt: [],
      text: "Il passaggio da slow start a **congestion avoidance** avviene **quando la finestra raggiunge la soglia** ssthresh. Non lo decide il ricevitore e non serve un timeout.|Da qui la cwnd cresce **di circa 1 segmento per RTT** (lineare): è la parte «additive increase» di AIMD." }, 4, CA);
    S({ ...MV("data", "RTT 4: 8 segmenti → 8 ACK"), at: "Tx", sl: "RTT 4: 8 → 9", title: "Congestion avoidance: +1 per RTT", pkt: seg(8),
      text: "Tornano 8 ACK, ma la cwnd sale solo di 1 in tutto il RTT (circa 1/cwnd per ogni ACK): 8 → 9.|La finestra cresce quindi in due modi: esponenziale in slow start, lineare in congestion avoidance." }, 5, CA);
    S({ ...MV("data", "RTT 5–7: 9, 10, 11 segmenti"), at: "Tx", sl: "RTT 5–7: → 12", title: "La cwnd continua a salire piano", pkt: seg(11),
      text: "9 → 10 → 11 → 12. TCP fa il controllo di congestione proprio così: **variando dinamicamente la dimensione della finestra** del trasmettitore." }, 8, CA);
    S({ ...MV("ack", "Ack duplicato ×3", 0, 1), at: "Rx", sl: "3 ACK duplicati", title: "Arrivano 3 ACK duplicati", pkt: [],
      text: "Un segmento si è perso e il ricevitore manda **3 ACK duplicati**. Gli altri segmenti però arrivano: la rete è un po' congestionata, non bloccata. È il primo dei due segnali di congestione." }, 8, CA);
    S({ at: "Tx", sl: "Reno: cwnd = soglia", title: "TCP Reno dopo 3 ACK duplicati", pkt: [],
      text: "Reazione di **TCP Reno**: ritrasmette subito il segmento perso (fast retransmit), poi **ssthresh = cwnd / 2 = 6** e **cwnd = ssthresh = 6**.|La finestra si **dimezza** (multiplicative decrease) e riparte già in congestion avoidance, senza tornare a 1." }, 9, CA);
    S({ ...MV("data", "RTT 9–10: 6, 7 segmenti"), at: "Tx", sl: "RTT: 6 → 8", title: "Di nuovo +1 per RTT", pkt: seg(7), text: "6 → 7 → 8, lineare." }, 11, CA);
    S({ ...MV("data", "Segmenti persi, nessun ACK", 1), at: "Tx", sl: "timeout", title: "Scade il timeout", pkt: seg(8),
      text: "Questa volta non torna niente e **scade il timeout**: è il segnale di congestione più grave." }, 11, CA);
    S({ at: "Tx", sl: "cwnd = 1", title: "Dopo un timeout: si riparte da 1", pkt: [],
      text: "Dopo un timeout: **ssthresh = cwnd / 2 = 4** e **cwnd = 1 MSS**. Si riparte con lo **slow start**: lo slow start si esegue all'inizio e dopo ogni timeout." }, 12, SS);
    S({ ...MV("data", "RTT: 1, 2 segmenti"), at: "Tx", sl: "SS: 1 → 4", title: "Slow start veloce fino alla nuova soglia", pkt: seg(2), text: "1 → 2 → 4: in due RTT la finestra torna alla soglia. Lo slow start non tiene il throughput basso: lo fa risalire in fretta." }, 14, SS);
    S({ ...MV("data", "RTT: 4 segmenti"), at: "Tx", sl: "CA: 4 → 5", title: "Soglia raggiunta: di nuovo lineare", pkt: seg(4), text: "cwnd = 4 = ssthresh: congestion avoidance, +1 per RTT." }, 15, CA);
    S({ at: "Tx", sl: "riassunto", title: "Riassunto della cwnd", pkt: [],
      text: "Inizio: cwnd = 1 MSS, **slow start** (+1 per ACK, ×2 per RTT) fino a **ssthresh**, poi **congestion avoidance** (+1 per RTT).|**3 ACK duplicati** (Reno): soglia = metà, cwnd = soglia. **Timeout**: soglia = metà, cwnd = 1, slow start.|Finestra effettiva = min(cwnd, rwnd): TCP varia la finestra sia per la congestione sia per il controllo di flusso.|UDP non ha controllo di congestione: se TCP e UDP condividono un link congestionato, sono le connessioni TCP a rallentare." }, 15, CA);
    return { nodes, links, steps, lanes: ["Tx", "Rx"], topo: true, lossy: true, panel: st => tcpChart(st.k ?? 0, PTS, SSV), sniff, defSniff: "all" };
  }
};


export function tcpChart(k: number, P: [number, string][], SSV: (k: number) => number) {
  const X0 = 44, X1 = 344, Y0 = 108, Y1 = 262, max = 13, dx = (X1 - X0) / (P.length - 1), Y = (v: number) => Y1 - (Y1 - Y0) * v / max, X = (i: number) => X0 + i * dx;
  const col: Record<string, string> = { ss: "#62a8ff", ca: "#7ee787" };
  let s = `<line x1="${X0}" y1="${Y1}" x2="${X1}" y2="${Y1}" stroke="#2a3e6e"/><line x1="${X0}" y1="${Y0 - 6}" x2="${X0}" y2="${Y1}" stroke="#2a3e6e"/>`;
  for (const v of [4, 8, 12]) s += `<line x1="${X0}" y1="${Y(v)}" x2="${X1}" y2="${Y(v)}" stroke="#1b2a4d"/><text class="wix" x="${X0 - 6}" y="${Y(v) + 3}" text-anchor="end">${v}</text>`;
  s += `<text class="wlab" x="${X0 + 5}" y="${Y0 + 4}">CWND (MSS)</text><text class="wix" x="${X1}" y="${Y1 + 13}" text-anchor="end">RTT →</text>`;
  const ss = SSV(k - 1); s += `<line x1="${X0}" y1="${Y(ss)}" x2="${X1}" y2="${Y(ss)}" stroke="#ffb454" stroke-dasharray="5 4" stroke-width="1.4"/><text class="wix" x="${X1}" y="${Y(ss) - 4}" text-anchor="end" style="fill:#ffb454">ssthresh ${ss}</text>`;
  const ev: [number, string][] = [[7.5, "3 ACK dup"], [10.5, "timeout"]];
  for (const [i, lab] of ev) if (k > Math.ceil(i)) s += `<line x1="${X0 + i * dx}" y1="${Y0}" x2="${X0 + i * dx}" y2="${Y1}" stroke="#ff7b6b" stroke-dasharray="2 3"/><text class="wix" x="${X0 + i * dx}" y="${Y0 - 2}" text-anchor="middle" style="fill:#ff7b6b">${lab}</text>`;
  const vis = P.slice(0, k);
  for (let i = 1; i < vis.length; i++) { const cut = (i === 8 || i === 11); s += `<line x1="${X(i - 1)}" y1="${Y(vis[i - 1][0])}" x2="${X(i)}" y2="${Y(vis[i][0])}" stroke="${col[vis[i][1]]}" stroke-width="2"${cut ? ' stroke-dasharray="3 3" opacity=".6"' : ""}/>`; }
  vis.forEach(([v, f], i: number) => { s += `<circle cx="${X(i)}" cy="${Y(v)}" r="${i === k - 1 ? 5.5 : 3.5}" fill="${col[f]}"${i === k - 1 ? ' stroke="#fff" stroke-width="1.5"' : ""}/>`; });
  const last = vis[vis.length - 1]; s += `<text x="${X(k - 1) + (k > 12 ? -8 : 8)}" y="${Y(last[0]) - 8}" text-anchor="${k > 12 ? "end" : "start"}" style="font-size:11px;font-weight:700">${last[0]}</text>`;
  s += `<g class="wleg"><circle cx="18" cy="285" r="4" fill="${col.ss}"/><text x="27" y="288">slow start</text><circle cx="104" cy="285" r="4" fill="${col.ca}"/><text x="113" y="288">congestion avoidance</text><line x1="246" y1="285" x2="262" y2="285" stroke="#ffb454" stroke-dasharray="4 3" stroke-width="1.4"/><text x="267" y="288">soglia</text></g>`;
  return s;
}
