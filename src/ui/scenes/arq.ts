import type { SceneDef, Step } from "./types";

/* ===== Scena 3 · Protocolli a finestra (ARQ) ===== */
export const arq: SceneDef = {
  id: "arq", title: "Protocolli a finestra (ARQ)", tag: "T4 · finestre", sub: "Stop-and-Wait, Go-Back-N e Selective Repeat con perdite, ACK duplicati, timeout e ritrasmissioni. ACK n vuol dire «aspetto la n».",
  vars: [["p", "Protocollo", [["sw", "Stop-and-Wait"], ["gbn", "Go-Back-N"], ["sr", "Selective Repeat"]]]],
  def: { p: "gbn" },
  build(o) {
    const P = o.p, sw = P === "sw", sr = P === "sr", W = sw ? 1 : 4;
    const nodes = [{ id: "Tx", name: "Trasmettitore", short: "Tx", sub: sw ? "finestra 1" : "Wt = 4", x: 60, y: 54, icon: "pc" },
      { id: "Rx", name: "Ricevitore", short: "Rx", sub: sw ? "finestra 1" : sr ? "Wr = 4" : "Wr = 1", x: 300, y: 54, icon: "server" }];
    const links = [{ id: "Tx-Rx", a: "Tx", b: "Rx" }];
    const N = sw ? 4 : 8, lab = (k: number) => sw ? String(k % 2) : String(k);
    let base = 0, exp = 0, t = 0; const acked = new Set<number>(), sent = new Set<number>(), del = new Set<number>(), buf = new Set<number>(), lost = new Set<number>();
    const win = () => ({
      tx: Array.from({ length: N }, (_, k) => ({ l: lab(k), s: k < base ? "ack" : k < base + W ? (sent.has(k) ? "sent" : "ok") : "out", ix: sw ? "U" + (k + 1) : "" })),
      rx: Array.from({ length: N }, (_, k) => ({ l: lab(k), s: del.has(k) ? "del" : buf.has(k) ? "buf" : k >= exp && k < exp + (sr ? 4 : 1) ? "win" : "out", ix: sw ? "U" + (k + 1) : "" })),
      txw: [base, Math.min(N, base + W) - 1], rxw: [exp, Math.min(N, exp + (sr ? 4 : 1)) - 1] });
    const tb = () => [{ id: "tx", t: "Trasmettitore", r: [["Primo in finestra (base)", sw ? `U${base + 1} (bit ${lab(base)})` : String(base)], ["In attesa di ACK", [...sent].filter(k => k >= base).map(k => sw ? `U${k + 1}` : k).join(", ") || "—"]] },
      { id: "rx", t: "Ricevitore", r: [["Aspetta", sw ? `bit ${lab(exp)}` : String(exp)], ["Consegnati al livello sopra", [...del].sort((a, b) => a - b).map(k => sw ? `U${k + 1}` : k).join(", ") || "—"]].concat(sr ? [["In buffer (fuori ordine)", [...buf].sort().join(", ") || "—"]] : []) }];
    const steps: Step[] = [], S = (st: Step) => { st.win = win(); st.tb = tb(); steps.push(st); };
    const T = () => (t += 0.25).toFixed(2).replace(".", ",");
    const pdu = (k: number) => [{ k: "PDU", L: 2, b: 30, name: "PDU dati", sum: `numero di sequenza ${lab(k)}`, f: [["seq", "Numero di sequenza", sw ? `${lab(k)} (1 bit: 0, 1, 0, 1…)` : String(k)], ["dati", "Dati", sw ? `unità U${k + 1}` : `unità ${k}`], ["crc", "Controllo errori", "ok"]] }];
    const ackP = (n: number) => [{ k: "ACK", L: 2, b: 12, name: "ACK", sum: `ACK ${lab(n)}: aspetto la ${lab(n)}`, f: [["ack", "Numero di ACK", `${lab(n)} (= ho ricevuto tutto fino a ${sw ? "quella prima" : n - 1}, ora aspetto la ${lab(n)})`]] }];
    const D = (k: number, opts: { lost?: number; re?: number }) => { sent.add(k); if (opts.lost) lost.add(k);
      return { moves: [{ p: ["Tx", "Rx"], c: "data", lost: !!opts.lost }], fr: { from: "Tx", to: "Rx", c: "data", lost: !!opts.lost, t: T(), src: "Tx", dst: "Rx", proto: "Dati", info: `PDU ${lab(k)}${sw ? ` (U${k + 1})` : ""}${opts.re ? " · ritrasmessa" : ""}${opts.lost ? " · PERSA" : ""}` }, pkt: pdu(k) }; };
    const A = (n: number, opts: { lost?: number; dup?: number | boolean }) => ({ moves: [{ p: ["Rx", "Tx"], c: "ack", lost: !!opts.lost }], fr: { from: "Rx", to: "Tx", c: "ack", lost: !!opts.lost, t: T(), src: "Rx", dst: "Tx", proto: "ACK", info: `ACK ${lab(n)}${opts.dup ? " · duplicato" : ""}${opts.lost ? " · PERSO" : ""}` }, pkt: ackP(n) });
    const txSlide = (n: number) => { for (let k = base; k < n; k++) acked.add(k); base = Math.max(base, n); };
    if (sw) {
      S({ at: "Tx", sl: "regole", title: "Stop-and-Wait: una unità alla volta", pkt: [],
        text: "Il trasmettitore manda **una sola unità dati** e poi si ferma finché non arriva l'ACK. Finestra di trasmissione = 1.|Basta numerare su **1 bit** (0, 1, 0, 1…): serve solo a distinguere un'unità nuova da una ritrasmessa. Qui le unità sono U1 (bit 0), U2 (bit 1), U3 (bit 0).|Convenzione del corso: **ACK n** vuol dire «ho ricevuto tutto prima, ora aspetto la n»." });
      S({ ...D(0, {}), at: "Tx", sl: "U1 (bit 0)", title: "Invia U1 con bit 0", text: "Il trasmettitore invia U1 e **avvia il timer**. Ne tiene una copia: se l'ACK non arriva in tempo, la ritrasmetterà." });
      del.add(0); exp = 1;
      steps[steps.length - 1].win = win(); steps[steps.length - 1].tb = tb();
      steps[steps.length - 1].text += " Arriva corretta: il ricevitore la consegna e ora aspetta il bit 1.";
      S({ ...A(1, {}), at: "Rx", sl: "ACK 1", title: "ACK 1: «aspetto il bit 1»", text: "" });
      txSlide(1); steps[steps.length - 1].win = win(); steps[steps.length - 1].tb = tb();
      steps[steps.length - 1].text = "L'ACK arriva: il trasmettitore ferma il timer, butta la copia di U1 e può mandare U2.";
      S({ ...D(1, { lost: 1 }), at: "Tx", sl: "U2 (bit 1) persa", title: "Invia U2 con bit 1, ma si perde", text: "U2 si perde sul canale (o arriva con errori e il ricevitore la scarta **senza mandare ACK**). Il ricevitore non sa nemmeno che è stata spedita." });
      S({ at: "Tx", sl: "timeout → ritrasmette", title: "Scade il timeout: ritrasmissione automatica", pkt: [],
        text: "Nessun ACK entro il timeout. Il trasmettitore **ritrasmette da solo** U2. È per questo che si chiamano protocolli **ARQ** (Automatic Repeat reQuest): lo scadere del timeout è la richiesta automatica di ritrasmissione. Il ricevitore non chiede niente." });
      S({ ...D(1, { re: 1 }), at: "Tx", sl: "U2 (bit 1) di nuovo", title: "U2 arriva", text: "" });
      del.add(1); exp = 2; steps[steps.length - 1].win = win(); steps[steps.length - 1].tb = tb();
      steps[steps.length - 1].text = "Questa volta arriva. Il ricevitore aspettava il bit 1: la consegna e ora aspetta il bit 0.";
      S({ ...A(2, { lost: 1 }), at: "Rx", sl: "ACK 0 perso", title: "ACK 0 inviato, ma si perde", text: "Il ricevitore conferma con ACK 0 («aspetto il bit 0»), ma **l'ACK si perde**. Il trasmettitore non sa che U2 è arrivata." });
      S({ at: "Tx", sl: "timeout → ritrasmette", title: "Timeout: il trasmettitore ritrasmette U2", pkt: [],
        text: "Dal punto di vista del trasmettitore, perdita del dato o perdita dell'ACK sono uguali: scade il timer e ritrasmette U2 (bit 1)." });
      S({ ...D(1, { re: 1 }), at: "Rx", sl: "U2 duplicata", title: "Arriva un duplicato: il bit lo smaschera", text: "Il ricevitore aspetta il bit 0 e arriva un bit 1: è un **duplicato** di U2. Lo **scarta** (non lo consegna due volte) ma **rimanda l'ACK** del numero atteso, ACK 0, altrimenti il trasmettitore resterebbe bloccato. Ecco perché basta 1 bit di numerazione." });
      S({ ...A(2, {}), at: "Rx", sl: "ACK 0", title: "ACK 0 arriva", text: "" });
      txSlide(2); steps[steps.length - 1].win = win(); steps[steps.length - 1].tb = tb();
      steps[steps.length - 1].text = "Ora il trasmettitore sa che U2 è arrivata e può mandare U3 con bit 0.";
      S({ at: "Tx", sl: "riassunto", title: "Riassunto Stop-and-Wait", pkt: [],
        text: "Una unità alla volta: dopo ogni invio si aspetta un intero **RTT**. Se il tempo di trasmissione è piccolo rispetto all'andata e ritorno, il canale resta quasi sempre fermo: efficienza bassa.|Memoria minima: una copia al trasmettitore, nessun buffer al ricevitore oltre al bit atteso." });
    } else {
      S({ at: "Tx", sl: "regole", title: sr ? "Selective Repeat: Wt = Wr = 4" : "Go-Back-N: Wt = 4, Wr = 1", pkt: [],
        text: `Il trasmettitore può avere fino a **4 unità inviate e non ancora confermate** (finestra di trasmissione). Le PDU da inviare sono 0, 1, 2, 3.|${sr ? "Il ricevitore ha una finestra di **4**: tiene in buffer le PDU arrivate fuori ordine, purché stiano nella finestra." : "Il ricevitore ha finestra **1**: accetta solo la PDU che aspetta e scarta tutte le altre. Non serve buffer."}|ACK **cumulativi**: **ACK n** vuol dire «ho tutto fino a n−1, aspetto la n». Quando arriva, la finestra del trasmettitore parte da n.` });
      const s1 = D(0, {}); del.add(0); exp = 1;
      S({ ...s1, at: "Tx", sl: "PDU 0", title: "PDU 0 arriva", text: "Il trasmettitore invia la 0 e avvia il suo timer. Il ricevitore aspettava la 0: la consegna e ora aspetta la 1." });
      const a1 = A(1, {}); txSlide(1);
      S({ ...a1, at: "Rx", sl: "ACK 1", title: "ACK 1: la finestra scorre", text: "ACK 1 = «ho la 0, aspetto la 1». La finestra del trasmettitore ora va da **1 a 4**: può mandare fino alla 4 senza altri ACK." });
      S({ ...D(1, { lost: 1 }), at: "Tx", sl: "PDU 1 persa", title: "PDU 1: si perde", text: "La PDU 1 si perde sul canale. Il trasmettitore non lo sa e, visto che è dentro la finestra, continua a trasmettere." });
      const d2 = D(2, {}); if (sr) buf.add(2);
      S({ ...d2, at: "Rx", sl: sr ? "PDU 2 in buffer" : "PDU 2 scartata", title: sr ? "PDU 2 fuori ordine: in buffer" : "PDU 2 fuori ordine: scartata",
        text: sr ? "Il ricevitore aspetta la 1 ma arriva la 2. È **dentro la finestra di ricezione** (1–4), quindi la **tiene in buffer**, ma non può ancora consegnarla: il livello sopra deve ricevere i dati in ordine." : "Il ricevitore aspetta la 1 e arriva la 2. Con Go-Back-N la finestra di ricezione è 1: **la scarta**, anche se è corretta. Il ricevitore non tiene buffer: gli basta sapere quale numero aspetta, come in Stop-and-Wait." });
      S({ ...A(1, { dup: 1 }), at: "Rx", sl: "ACK 1 dup", title: "Di nuovo ACK 1", text: "Il ricevitore risponde comunque con l'ACK del numero che aspetta: **ACK 1**. Per il trasmettitore è un ACK duplicato: non fa scorrere la finestra." });
      const d3 = D(3, {}); if (sr) buf.add(3);
      S({ ...d3, at: "Rx", sl: sr ? "PDU 3 in buffer" : "PDU 3 scartata", title: sr ? "PDU 3: in buffer anche lei" : "PDU 3: scartata anche lei", text: sr ? "Anche la 3 sta nella finestra: in buffer. Il ricevitore ha 0 consegnata, 2 e 3 in attesa del buco." : "Stessa cosa: aspetta la 1, arriva la 3, la scarta." });
      S({ ...A(1, { dup: 1 }), at: "Rx", sl: "ACK 1 dup", title: "Ancora ACK 1: sintomo di una perdita", text: "Il trasmettitore riceve **ACK 1 più volte di seguito**. ACK uguali ripetuti vogliono dire che il ricevitore continua ad aspettare la stessa unità: si è persa **un'unità dati** (non un ACK). TCP sfrutta proprio questo nel fast retransmit." });
      S({ at: "Tx", sl: "timeout → " + (sr ? "1, 2, 3" : "torna a 1"), title: sr ? "Scade il timer della finestra: 1, 2 e 3" : "Timeout della 1: si torna indietro",
        pkt: [], text: sr ? "Negli appunti Selective Repeat ha, come Go-Back-N, **un solo timer per la finestra**. Con ACK **cumulativi** il trasmettitore ha visto solo ACK 1: non sa che 2 e 3 sono arrivate. Quando il timer scade ritrasmette **1, 2 e 3**, tutte quelle non confermate.|(Con un ACK per ogni singola PDU ritrasmetterebbe solo la 1.)" : "Scade il timer della 1. Go-Back-N **torna indietro**: ritrasmette la 1 **e tutte quelle inviate dopo** (2 e 3), perché sa che il ricevitore le ha scartate." });
      const r1 = D(1, { re: 1 });
      if (sr) { del.add(1); del.add(2); del.add(3); buf.clear(); exp = 4; } else { del.add(1); exp = 2; }
      S({ ...r1, at: "Rx", sl: sr ? "PDU 1 → consegna 1,2,3" : "PDU 1 consegnata", title: sr ? "Arriva la 1: si chiude il buco" : "Arriva la 1", text: sr ? "Arriva la 1, quella che mancava. Il ricevitore consegna **1, 2 e 3** in ordine (2 e 3 erano in buffer) e ora aspetta la 4." : "Arriva la 1: la consegna e ora aspetta la 2." });
      const a2 = A(sr ? 4 : 2, {}); txSlide(sr ? 4 : 2);
      S({ ...a2, at: "Rx", sl: sr ? "ACK 4" : "ACK 2", title: sr ? "ACK 4 conferma tutto" : "ACK 2", text: sr ? "Un solo **ACK 4** conferma tutto fino alla 3: è il vantaggio degli ACK cumulativi. La finestra del trasmettitore è vuota." : "ACK 2: la finestra scorre a 2–5." });
      const r2 = D(2, { re: 1 }); if (!sr) { del.add(2); exp = 3; }
      S({ ...r2, at: "Rx", sl: sr ? "PDU 2 duplicata" : "PDU 2 consegnata", title: sr ? "La 2 ritrasmessa è un duplicato" : "Arriva la 2", text: sr ? "La 2 ritrasmessa arriva ma il ricevitore l'ha già consegnata: è un **duplicato**, la scarta e rimanda l'ACK del numero atteso, ACK 4. I duplicati nascono da ritrasmissioni non necessarie (qui per gli ACK cumulativi; in generale anche per un timeout troppo breve)." : "Arriva la 2: consegnata, ora aspetta la 3." });
      const a3 = A(sr ? 4 : 3, { dup: sr }); txSlide(sr ? 4 : 3);
      S({ ...a3, at: "Rx", sl: sr ? "ACK 4" : "ACK 3", title: sr ? "ACK 4 di nuovo" : "ACK 3", text: sr ? "Il trasmettitore ha già tutto confermato: questo ACK non cambia niente." : "ACK 3: la finestra scorre." });
      const r3 = D(3, { re: 1 }); if (!sr) { del.add(3); exp = 4; }
      S({ ...r3, at: "Rx", sl: sr ? "PDU 3 duplicata" : "PDU 3 consegnata", title: sr ? "Anche la 3 è un duplicato" : "Arriva la 3", text: sr ? "Scartata, ACK 4." : "Arriva la 3: consegnata. Ora il ricevitore aspetta la 4." });
      const a4 = A(4, { dup: sr }); txSlide(4);
      S({ ...a4, at: "Rx", sl: "ACK 4", title: "ACK 4: tutto confermato", text: "Tutte e quattro le PDU sono arrivate e confermate." });
      S({ at: "Tx", sl: "riassunto", title: sr ? "Riassunto Selective Repeat" : "Riassunto Go-Back-N", pkt: [],
        text: sr ? "Il ricevitore tiene in buffer ciò che arriva fuori ordine (più memoria al ricevitore). Per non confondere unità nuove e vecchie servono abbastanza numeri di sequenza: **Wt + Wr ≤ 2^k** con k bit di numerazione." : "La complessità in più rispetto a Stop-and-Wait sta tutta nel **trasmettitore** (copie di più unità, timer). Il ricevitore resta semplice come in Stop-and-Wait. Numeri di sequenza: servono almeno **Wt + 1** valori, cioè k ≥ log2(Wt + 1)." });
    }
    return { nodes, links, steps, lanes: ["Tx", "Rx"], topo: true, arq: true,
      sniff: [{ id: "rx", label: "Cosa arriva", test: fr => !fr.lost }, { id: "all", label: "Tutto, anche le perse", test: () => true }], defSniff: "all" };
  }
};
