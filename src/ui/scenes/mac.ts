import type { SceneDef, Step, Frame } from "./types";

/* ===== Scena 5 · Accesso multiplo: ALOHA, Slotted ALOHA, CSMA/CD ===== */
export const mac: SceneDef = {
  id: "mac", title: "Accesso multiplo: ALOHA e CSMA/CD", tag: "T5 · accesso", sub: "Tre stazioni su un canale condiviso: ALOHA, Slotted ALOHA e CSMA/CD con collisioni, finestra di vulnerabilità, trama minima, backoff e persistenza.",
  vars: [["p", "Protocollo", [["aloha", "ALOHA"], ["slot", "Slotted ALOHA"], ["cd", "CSMA/CD"]]]],
  def: { p: "aloha" },
  build(o) {
    const P = o.p, cd = P === "cd";
    const nodes = [{ id: "A", name: "A", sub: cd ? "estremo sinistro" : "stazione", x: 40, y: 54, icon: "pc" },
      { id: "B", name: "B", sub: cd ? "al centro" : "stazione", x: 180, y: 54, icon: "pc" },
      { id: "C", name: "C", sub: cd ? "estremo destro" : "stazione", x: 320, y: 54, icon: "pc" }];
    const links = [{ id: "A-B", a: "A", b: "B" }, { id: "B-C", a: "B", b: "C" }];
    const steps: Step[] = [], bars: { r: string; a: number; b: number; k: string; from: number; to: number; }[] = [], marks: { r: string; t: number; lab: string; from: number; }[] = [];
    const tl = cd ? { t0: 0, t1: 1100, ticks: [0, 100, 200, 400, 600, 800, 1000], unit: "τ = 100" } : { t0: 800, t1: 1900, ticks: [900, 1100, 1300, 1500, 1700, 1900], unit: "T = 200", slots: P === "slot" ? [800, 1000, 1200, 1400, 1600, 1800] : null };
    const bar = (r: string, a: number, b: number, k: string, to?: number|undefined) => bars.push({ r, a, b, k, from: steps.length, to: to === undefined ? 99 : to });
    const mark = (r: string, t: number, lab: string) => marks.push({ r, t, lab, from: steps.length });
    const st0 = {}; let state: Record<string, string> = { A: "—", B: "—", C: "—" };
    const S = (st: Step, stt?: { A?: string; B?: string; C?: string; }|undefined) => { if (stt) state = Object.assign({}, state, stt); st.tb = [{ id: "st", t: "Stazioni", r: ["A", "B", "C"].map(n => [n, state[n]]) }]; st.i = steps.length; steps.push(st); };
    const fr = (from: string, info: string, lost: number, t: number): Frame => ({ from, to: from === "C" ? "A" : "C", c: "data", bc: 1, lost: !!lost, seen: ["A", "B", "C"], t: String(t), src: from, dst: "tutti (broadcast)", proto: cd ? "802.3" : "ALOHA", info: info + (lost ? " · COLLISIONE" : "") });
    const mv = (from: string, lost?: number|undefined) => ({ moves: [{ p: from === "C" ? ["C", "B", "A"] : from === "A" ? ["A", "B", "C"] : ["B", "C"], c: "data", lost: !!lost }].concat(from === "B" ? [{ p: ["B", "A"], c: "data", lost: !!lost }] : []) });
    const trama = (a: number, b: number, extra?: undefined) => [{ k: "Trama", L: 2, b: 30, name: "Trama", sum: `dal tempo ${a} al ${b}`, f: [["t", "Inizio – fine", `${a} – ${b}`], ["dur", "Durata", cd ? `${b - a} (la trama intera dura 300 ≥ 2τ)` : "T = 200 (tutte uguali)"]].concat(extra || []) }];
    if (P === "aloha") {
      S({ at: "A", sl: "regole", title: "ALOHA: si trasmette e basta", pkt: [],
        text: "Tre stazioni condividono lo stesso canale broadcast. In ALOHA una stazione **trasmette appena ha una trama**, **indipendentemente dallo stato del canale**: non ascolta prima.|Non c'è nessun controllo preventivo delle interferenze. Se due trame si sovrappongono anche di poco è una **collisione** e vanno perse entrambe. Chi ha trasmesso se ne accorge perché non arriva la conferma, e ritrasmette dopo un **ritardo casuale**.|Tutte le trame durano T = 200." }, { A: "inattiva", B: "inattiva", C: "inattiva" });
      bar("A", 1100, 1300, "ok", 1);
      S({ ...mv("A"), fr: fr("A", "Trama di A, 1100–1300", 0, 1100), at: "A", sl: "A: 1100–1300", title: "A trasmette da 1100 a 1300", pkt: trama(1100, 1300), text: "A ha una trama pronta e la manda subito, dal tempo 1100 al 1300." }, { A: "trasmette" });
      bar("A", 1100, 1300, "col"); bar("B", 910, 1110, "col");
      S({ ...mv("B", 1), fr: fr("B", "Trama di B, 910–1110", 1, 910), at: "B", sl: "B: 910 → collisione", title: "B era partito a 910: collisione", pkt: trama(910, 1110),
        text: "B aveva cominciato a 910, quindi la sua trama finisce a 1110. Tra 1100 e 1110 le due trame si sovrappongono: **10 unità di tempo bastano** per rovinarle **entrambe**." }, { A: "collisione", B: "collisione" });
      bar("C", 890, 1090, "ghost", 3); bar("C", 1310, 1510, "ghost", 3);
      S({ at: "A", sl: "vulnerabilità 2T", title: "Finestra di vulnerabilità: 2T", pkt: [], span: [900, 1300, "vulnerabilità 2T"],
        text: "La trama di A (1100–1300) collide con qualunque trama che **inizi tra 900 e 1300**: se parte prima di 900 finisce prima di 1100, se parte dopo 1300 A ha già finito.|La finestra di vulnerabilità di ALOHA è quindi **2T**. In tratteggio due trame che **non** collidono, a 890 e a 1310. Una che parte a 910 invece collide." }, { C: "prova" });
      bar("A", 1450, 1650, "ok"); bar("B", 1700, 1900, "ok");
      S({ ...mv("A"), fr: fr("A", "A ritrasmette, 1450–1650", 0, 1450), at: "A", sl: "ritrasmissioni", title: "Ritrasmissione dopo un ritardo casuale", pkt: trama(1450, 1650),
        text: "A e B ritrasmettono dopo un **ritardo casuale**, diverso per ciascuno: A a 1450, B a 1700. Questa volta non si sovrappongono.|Se il ritardo fosse **fisso** e uguale per tutti, ricollidrebbero all'infinito: per questo è casuale." }, { A: "ok (ritrasmessa)", B: "ok (ritrasmessa)", C: "inattiva" });
      S({ at: "A", sl: "riassunto", title: "Riassunto ALOHA", pkt: [],
        text: "**Pro**: semplicissimo, nessuna sincronizzazione. Con una sola trama in rete il **ritardo di accesso è nullo**: si trasmette subito.|**Contro**: finestra di vulnerabilità 2T, traffico smaltito massimo circa **18%** (1/2e).|**Instabilità**: oltre una certa soglia di traffico offerto le collisioni crescono più dei successi, le ritrasmissioni aggiungono altro carico e il **traffico smaltito diminuisce**." });
    } else if (P === "slot") {
      S({ at: "A", sl: "regole", title: "Slotted ALOHA: si parte solo a inizio slot", pkt: [],
        text: "Il tempo è diviso in **slot** lunghi quanto una trama (T = 200: 1000, 1200, 1400…). Le stazioni devono essere **sincronizzate** sugli slot.|Una stazione con una trama pronta **aspetta l'inizio dello slot successivo** e trasmette, ancora senza ascoltare il canale." }, { A: "inattiva", B: "inattiva", C: "inattiva" });
      bar("B", 910, 1000, "wait"); bar("B", 1000, 1200, "ok"); bar("A", 1100, 1200, "wait"); bar("A", 1200, 1400, "ok");
      S({ ...mv("A"), fr: fr("A", "Trama di A, slot 1200–1400", 0, 1200), at: "A", sl: "attesa dello slot", title: "Stessi istanti di prima: niente collisione", pkt: trama(1200, 1400),
        text: "Gli stessi casi di ALOHA: B pronto a 910, A pronto a 1100. B aspetta lo slot del 1000, A quello del 1200. Le trame **non si sovrappongono più**.|Il prezzo è l'attesa: A era pronto a 1100 e parte a 1200. Con una sola trama in rete Slotted ALOHA ha un **ritardo di accesso maggiore** di ALOHA (in media mezzo slot)." }, { A: "trasmette", B: "ok" });
      bar("C", 1250, 1400, "wait"); bar("B", 1310, 1400, "wait"); bar("C", 1400, 1600, "col"); bar("B", 1400, 1600, "col");
      S({ ...mv("C", 1), fr: fr("C", "C e B nello slot 1400–1600", 1, 1400), at: "C", sl: "stesso slot → collisione", title: "Due pronte nello stesso slot: collisione", pkt: trama(1400, 1600), span: [1200, 1400, "vulnerabilità T"],
        text: "C è pronta a 1250, B a 1310: aspettano entrambe lo slot del 1400 e partono insieme. Collisione **completa**, su tutto lo slot.|Collidono solo le trame diventate pronte **durante lo stesso slot**: la finestra di vulnerabilità è **T**, la metà di ALOHA." }, { A: "ok", B: "collisione", C: "collisione" });
      S({ at: "A", sl: "riassunto", title: "Riassunto Slotted ALOHA", pkt: [],
        text: "Dopo la collisione B e C ritrasmettono in uno slot scelto a caso.|**Rispetto ad ALOHA**: vulnerabilità T invece di 2T, traffico smaltito massimo circa **37%** (1/e) invece di 18%, quindi miglior sfruttamento del canale. Ma serve la **sincronizzazione** degli slot (ALOHA è più semplice) e c'è l'attesa dello slot.|Resta **instabile** come ALOHA: con troppo traffico offerto il traffico smaltito crolla." });
    } else {
      S({ at: "A", sl: "regole", title: "CSMA/CD: ascolta, trasmetti, ascolta ancora", pkt: [],
        text: "Bus Ethernet condiviso con A e C agli estremi e B al centro. Il segnale impiega **τ = 100** da un estremo all'altro.|**CSMA** (Carrier Sense): prima di trasmettere si **ascolta il canale** e si parte solo se lo si **sente libero**.|**CD** (Collision Detection): **mentre trasmette** la stazione continua ad ascoltare. Se sente una collisione si ferma, manda un breve segnale di jam e riprova dopo un backoff casuale." }, { A: "inattiva", B: "inattiva", C: "inattiva" });
      bar("A", 0, 60, "ok", 1);
      S({ ...mv("A"), fr: fr("A", "A trasmette dal tempo 0", 0, 0), at: "A", sl: "A: libero → parte", title: "A sente il canale libero e parte", pkt: trama(0, 300), text: "A ascolta, il canale è libero, trasmette dal tempo 0. Il suo segnale arriverà a B a 50 e a C a 100." }, { A: "trasmette" });
      bar("A", 0, 100, "ok", 2); bar("C", 60, 100, "ok", 2);
      S({ ...mv("C"), fr: fr("C", "C trasmette dal tempo 60", 0, 60), at: "C", sl: "C: «libero» → parte", title: "A 60 C sente libero e parte anche lui", pkt: trama(60, 360),
        text: "Al tempo 60 C ascolta: il segnale di A non è ancora arrivato da lui (arriva a 100), quindi **sente il canale libero** e trasmette.|Sentirlo libero non vuol dire che sia libero davvero: per il **ritardo di propagazione** due stazioni dello stesso dominio di collisione possono collidere anche ascoltando prima. Il carrier sense riduce le collisioni, non le elimina." }, { C: "trasmette" });
      bar("A", 0, 160, "col"); bar("A", 160, 180, "jam"); bar("C", 60, 100, "col"); bar("C", 100, 120, "jam");
      mark("C", 100, "rileva a 100"); mark("B", 110, "sente da 110"); mark("A", 160, "rileva a 160");
      S({ ...mv("A", 1), fr: fr("A", "Le due trame si scontrano", 1, 100), at: "B", sl: "collisione", title: "Collisione: ognuno la sente in un momento diverso", pkt: [],
        text: "**C** riceve il segnale di A a 100: rileva la collisione, smette e manda il jam. **B**, al centro, riceve A da 50 e C da 110: sente la sovrapposizione da 110. **A** riceve il segnale di C solo a 60 + 100 = **160**.|Quanto e quando ogni nodo sente la collisione **dipende dalla sua posizione** rispetto ai due trasmettitori.|Il **dominio di collisione** è la parte di rete in cui viene rilevata una stessa collisione. Una trama va a buon fine solo se durante la trasmissione non si rileva una ricezione simultanea." }, { A: "collisione → jam", B: "sente la collisione", C: "collisione → jam" });
      S({ at: "A", sl: "trama minima ≥ 2τ", title: "Perché esiste una trama minima", pkt: [], span: [0, 200, "2τ"],
        text: "Caso peggiore: C parte un istante prima che arrivi il segnale di A. A se ne accorge solo dopo quasi **2τ** (andata e ritorno). Se la trama di A durasse meno di 2τ, A avrebbe già finito e **non saprebbe** della collisione.|Quindi la trama deve durare **almeno 2τ**: in Ethernet il minimo è **64 byte** (fino a 1518). Trama minima e **estensione massima** della rete sono legate (vale anche l'attenuazione dei segnali).|**Fast Ethernet** (100 Mbit/s) ha tenuto lo stesso MAC e la stessa trama minima: la trama dura 10 volte meno, quindi il dominio di collisione è circa **10 volte più piccolo**. **Gigabit** ha invece **aumentato la dimensione minima** delle PDU." });
      bar("A", 400, 700, "ok"); bar("C", 120, 500, "wait");
      S({ ...mv("A"), fr: fr("A", "A ritrasmette, 400–700", 0, 400), at: "A", sl: "backoff → A riparte", title: "Backoff casuale: A ritrasmette", pkt: trama(400, 700),
        text: "Dopo la collisione ognuno aspetta un **tempo casuale** (backoff esponenziale binario: a ogni nuova collisione l'intervallo tra cui si estrae raddoppia). A estrae un tempo breve, ascolta, trova libero e ritrasmette da 400 a 700." }, { A: "trasmette", B: "inattiva", C: "backoff" });
      bar("C", 500, 800, "wait"); bar("C", 800, 1100, "ok");
      S({ ...mv("C"), fr: fr("C", "C trasmette appena libero, 800", 0, 800), at: "C", sl: "persistenza", title: "Canale occupato: la persistenza", pkt: trama(800, 1100),
        text: "A 500 C finisce il backoff, ascolta e trova il canale **occupato** da A. Cosa fa adesso è la **persistenza**.|**1-persistente** (Ethernet): resta in ascolto e **trasmette appena il canale si libera** (qui a 800, quando la coda del segnale di A è passata da C).|**Non persistente**: rinuncia, aspetta un **tempo casuale** e poi **riascolta**." }, { A: "ok", C: "1-persistente: aspetta e parte" });
      S({ at: "A", sl: "riassunto", title: "Riassunto CSMA/CD e switch", pkt: [],
        text: "Ascolto prima (CSMA), ascolto durante (CD), trama ≥ 2τ, backoff casuale dopo una collisione, persistenza quando il canale è occupato.|Oggi gli host sono collegati a uno **switch in full-duplex**: ogni porta è un collegamento punto-punto con due canali separati, **nessuna collisione**, quindi CSMA/CD di fatto non serve. Switch e bridge **separano i domini di collisione**." });
    }
    return { nodes, links, steps, lanes: ["A", "B", "C"], topo: true, lossy: true, panel: st => macChart(st.i ?? 0, tl, bars, marks, st.span),
      sniff: [{ id: "ok", label: "Riuscite", test: f => !f.lost }, { id: "all", label: "Tutte", test: () => true }], defSniff: "all" };
  }
};


export function macChart(i: number, tl: { t0: number; t1: number; ticks: number[]; unit: string; slots?: undefined; }|{ t0: number; t1: number; ticks: number[]; unit: string; slots: number[]|null; }, bars: { r: string; a: number; b: number; k: string; from: number; to: number; }[], marks: { r: string; t: number; lab: string; from: number; }[], win?: [number, number, string]) {
  const X0 = 44, X1 = 344, X = (t: number) => X0 + (t - tl.t0) / (tl.t1 - tl.t0) * (X1 - X0), RY: Record<string, number> = { A: 132, B: 176, C: 220 }, AX = 252;
  const fill: Record<string, string[]> = { ok: ["#173f30", "#4fe0a8"], col: ["#4a1d1d", "#ff7b6b"], jam: ["#ff7b6b", "#ff7b6b"], wait: ["none", "#7d8fb8"], ghost: ["none", "#4fe0a8"] };
  let s = `<text class="wlab" x="8" y="112">TEMPO</text>`;
  if (tl.slots) for (const t of tl.slots) s += `<line x1="${X(t)}" y1="114" x2="${X(t)}" y2="${AX}" stroke="#2a3e6e" stroke-dasharray="2 3"/>`;
  if (win) s += `<rect x="${X(win[0])}" y="114" width="${X(win[1]) - X(win[0])}" height="${AX - 114}" fill="#ffb454" opacity=".12"/><text class="wix" x="${(X(win[0]) + X(win[1])) / 2}" y="${AX - 4}" text-anchor="middle" style="fill:#ffb454">${win[2]}</text>`;
  for (const r of ["A", "B", "C"]) s += `<text x="14" y="${RY[r] + 4}" style="font-size:11px;font-weight:700">${r}</text><line x1="${X0}" y1="${RY[r] + 12}" x2="${X1}" y2="${RY[r] + 12}" stroke="#1b2a4d"/>`;
  for (const b of bars) { if (b.from > i || b.to < i) continue; const [f, st] = fill[b.k], dash = b.k === "wait" || b.k === "ghost" ? ' stroke-dasharray="3 2"' : "";
    s += `<rect x="${X(b.a)}" y="${RY[b.r] - (b.k === "jam" ? 4 : 9)}" width="${Math.max(2, X(b.b) - X(b.a))}" height="${b.k === "jam" ? 8 : 18}" rx="3" fill="${f}" stroke="${st}" stroke-width="1.3"${dash}/>`;
    if (b.k === "wait" && X(b.b) - X(b.a) > 34) s += `<text class="wix" x="${(X(b.a) + X(b.b)) / 2}" y="${RY[b.r] + 3}" text-anchor="middle">attesa</text>`; }
  for (const m of marks) if (m.from <= i) s += `<text class="xmark" x="${X(m.t)}" y="${RY[m.r] - 12}">✕</text><text class="wix" x="${Math.min(X(m.t) + 6, 300)}" y="${RY[m.r] + 25}" style="fill:#ff7b6b">${m.lab}</text>`;
  s += `<line x1="${X0}" y1="${AX}" x2="${X1}" y2="${AX}" stroke="#2a3e6e"/>` + tl.ticks.map((t) => `<text class="wix" x="${X(t)}" y="${AX + 12}" text-anchor="middle">${t}</text>`).join("") + `<text class="wix" x="${X1}" y="${AX + 24}" text-anchor="end">${tl.unit}</text>`;
  s += `<g class="wleg"><rect x="14" y="281" width="10" height="8" rx="2" fill="#173f30" stroke="#4fe0a8"/><text x="28" y="288">riuscita</text><rect x="80" y="281" width="10" height="8" rx="2" fill="#4a1d1d" stroke="#ff7b6b"/><text x="94" y="288">collisione</text><rect x="158" y="281" width="10" height="8" rx="2" fill="none" stroke="#7d8fb8" stroke-dasharray="3 2"/><text x="172" y="288">attesa / prova</text>${tl.unit.startsWith("τ") ? `<rect x="258" y="283" width="10" height="4" fill="#ff7b6b"/><text x="272" y="288">jam</text>` : ""}</g>`;
  return s;
}
