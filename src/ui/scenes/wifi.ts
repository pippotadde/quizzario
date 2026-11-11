import type { PanelData, SceneDef, Step, StepTable, Header, Frame } from "./types";
import { esc } from "../dom";

/* ===== Scena 13 · Wi-Fi: ACK, terminale nascosto, RTS/CTS e NAV (fase 4, blocco 8) ===== */
export function wifiPanel(pn: PanelData | undefined) {
  if (!pn) return "";
  const T = (x: number, y: number, t: unknown, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${esc(t)}</text>`;
  const COL: Record<string, string> = { data: "#f7d154", ack: "#4fe0a8", ctl: "#62a8ff", col: "#ff6b6b", idle: "#2a3e6e", wait: "#2a3e6e" };
  let s = `<ellipse cx="56" cy="86" rx="138" ry="62" fill="#62a8ff" fill-opacity=".05" stroke="#62a8ff" stroke-opacity=".45" stroke-dasharray="5 4"/><ellipse cx="304" cy="86" rx="138" ry="62" fill="#ffb454" fill-opacity=".05" stroke="#ffb454" stroke-opacity=".45" stroke-dasharray="5 4"/>` +
    T(12, 34, "portata di A", "fill:#62a8ff;font-size:9px") + T(348, 34, "portata di B", "fill:#ffb454;font-size:9px", "end");
  if (pn.hid) s += `<line x1="80" y1="140" x2="280" y2="140" stroke="#ff6b6b" stroke-dasharray="4 4"/>` + T(180, 154, "A e B non si sentono", "fill:#ff6b6b;font-weight:700", "middle");
  const Y: Record<string, number> = { A: 184, AP: 208, B: 232 }, X = (t: number) => 40 + t * 3.12;
  s += T(8, 170, "Canale nel tempo →", "fill:var(--st-mut);font-size:9px");
  for (const [n, y] of Object.entries(Y)) s += T(8, y + 13, n, "fill:var(--st-ink);font-weight:700") + `<line x1="40" y1="${y + 9}" x2="352" y2="${y + 9}" stroke="#22325a"/>`;
  for (const [n, a, l, lab, c] of pn.tl || []) {
    const x = X(a), w = l * 3.12, y = Y[n];
    if (c === "nav") s += `<rect x="${x}" y="${y + 1}" width="${w}" height="16" rx="3" fill="#7d8fb8" fill-opacity=".18" stroke="#7d8fb8" stroke-dasharray="3 2"/>` + T(x + w / 2, y + 12.5, lab, "fill:#c3d0ee;font-size:9px", "middle");
    else if (c === "wait") s += `<rect x="${x}" y="${y + 4}" width="${w}" height="10" rx="3" fill="none" stroke="#7d8fb8" stroke-dasharray="2 2"/>` + T(x + w / 2, y + 12, lab, "fill:#9fb0d6;font-size:8.5px", "middle");
    else s += `<rect x="${x}" y="${y + 1}" width="${w}" height="16" rx="3" fill="${COL[c]}"/>` + T(x + w / 2, y + 12.5, lab, `fill:#0a1124;font-size:9px;font-weight:700`, "middle");
  }
  (pn.lines || []).forEach((l: unknown, k: number) => s += T(10, 266 + k * 15, l, k === pn.lines.length - 1 ? "fill:#4fe0a8;font-weight:700" : "fill:var(--st-ink)"));
  return s;
}
export const wifi: SceneDef = (() => {
  const nodes = [{ id: "A", name: "A", sub: "stazione", x: 56, y: 86, icon: "pc" }, { id: "AP", name: "AP", sub: "access point", x: 180, y: 86, icon: "router" }, { id: "B", name: "B", sub: "stazione", x: 304, y: 86, icon: "pc" }];
  const links = [{ id: "A-AP", a: "A", b: "AP" }, { id: "AP-B", a: "AP", b: "B" }];
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const FR = (from: string, to: string, c: string, t: string, proto: string, info: string, seen?: string[]|undefined): Frame => ({ from, to, c, t, src: from, dst: to, proto, info, seen: seen || [to] });
  const H = (tipo: string, dur: string, a1: string, a2: string): Header => ({ k: "802.11", L: 2, b: tipo === "Dati" ? 24 : 10, name: "Intestazione 802.11 · " + tipo, sum: `${a2} → ${a1}`, f: [["fc", "Tipo di trama", tipo], ["dur", "Duration (tempo prenotato, per il NAV)", dur], ["a1", "Indirizzo 1: chi riceve", a1], ["a2", "Indirizzo 2: chi trasmette", a2]] });
  const FCS = { k: "FCS", L: 2, b: 4, tr: 1, name: "FCS (coda)", sum: "CRC: il ricevitore controlla la trama", f: [["crc", "Frame Check Sequence", "CRC-32"]] };
  const IPD = { k: "IP", L: 3, b: 20, name: "Datagram IP", sum: "i dati di A", f: [["d", "Contenuto", "intestazione IP + dati"]] };
  const DATA = (dur: string) => [H("Dati", dur, "AP", "A"), IPD, FCS], ACK = [H("ACK", "0", "A", "AP"), FCS];
  const RTS = [H("RTS", "tempo per CTS + dati + ACK", "AP", "A"), FCS], CTS = [H("CTS", "tempo per dati + ACK", "A", "AP"), FCS];
  const base = [["A", 0, 8, "DIFS", "wait"]];
  const hs = base.concat([["A", 8, 8, "RTS", "ctl"], ["AP", 19, 8, "CTS", "ctl"], ["B", 27, 68, "NAV: zitto", "nav"]]);
  const steps: Step[] = [
    { at: "AP", sl: "dati + ACK", title: "Wi-Fi: ogni trama unicast corretta va confermata con un ACK", pkt: DATA("tempo per l'ACK"), add: ["802.11"],
      moves: [{ p: ["A", "AP"], c: "data" }], fr: FR("A", "AP", "data", "0,000", "802.11", "Dati A → AP"),
      pn: { tl: base.concat([["A", 8, 42, "DATI", "data"], ["AP", 50, 4, "", "wait"], ["AP", 54, 8, "ACK", "ack"]]), lines: ["Chi trasmette via radio non sente le collisioni", "ACK dopo un SIFS, se la trama è corretta"] },
      tb: tab("ACK nel Wi-Fi", [["Quando", "per ogni trama unicast ricevuta correttamente", true], ["Chi lo manda", "il ricevitore, chiunque sia (AP o stazione)"], ["Dopo quanto", "un SIFS, l'attesa più breve"], ["Perché", "via radio non si rilevano le collisioni (niente CD)"]]),
      text: "Nel Wi-Fi una stazione **non può ascoltare mentre trasmette**: il suo segnale copre tutto il resto. Quindi **non rileva le collisioni** come fa Ethernet con CSMA/CD; usa **CSMA/CA**: ascolta, aspetta un **DIFS** a canale libero, poi trasmette.|Per sapere se la trama è arrivata, il ricevitore manda un **ACK**: è **obbligatorio per ogni trama unicast ricevuta correttamente**, chiunque sia il ricevitore (AP o stazione). Parte dopo un **SIFS**, l'attesa più corta, così nessun altro si infila prima.|Se l'ACK non arriva, il trasmettitore **ritrasmette**." },
    { at: "AP", sl: "terminale nascosto", title: "Il terminale nascosto: A e B sentono l'AP, non si sentono tra loro", pkt: [], sx: "Nessuna trama: guarda le portate radio disegnate sopra.",
      pn: { hid: 1, tl: [], lines: ["A è nella portata dell'AP, B anche", "ma A e B sono troppo lontani per sentirsi", "B non sente A: è un terminale nascosto"] },
      tb: tab("Terminale nascosto", [["A e AP", "si sentono"], ["B e AP", "si sentono"], ["A e B", "NON si sentono", true], ["Conseguenza", "il carrier sense non basta: B trova il canale «libero» mentre A trasmette"]]),
      text: "Le portate radio non sono uguali per tutti. Qui **A e B** sentono entrambi l'**access point**, ma sono troppo lontani per **sentirsi tra loro**: B è un **terminale nascosto** per A, e viceversa.|Il **carrier sense** funziona solo se chi trasmette si sente: B ascolta il canale, **non sente A**, e lo crede libero anche mentre A sta trasmettendo all'AP." },
    { at: "AP", sl: "collisione", title: "Trasmettono insieme: collisione all'AP, nessun ACK", pkt: DATA("tempo per l'ACK"),
      moves: [{ p: ["A", "AP"], c: "data", drop: 1 }, { p: ["B", "AP"], c: "data", drop: 1 }], fr: FR("A", "AP", "data", "0,100", "802.11", "Dati di A e di B insieme: collisione all'AP", ["AP"]),
      pn: { hid: 1, tl: base.concat([["A", 8, 42, "DATI", "data"], ["B", 20, 42, "DATI", "data"], ["AP", 20, 30, "✕ collisione", "col"], ["A", 52, 30, "aspetta l'ACK…", "wait"], ["B", 64, 30, "aspetta l'ACK…", "wait"]]),
        lines: ["All'AP due segnali sovrapposti: trama errata", "Nessun NACK nel Wi-Fi: semplicemente niente ACK", "A e B aspettano l'ACK invano e ritrasmettono"] },
      tb: tab("Cosa succede", [["All'AP", "le due trame si sovrappongono: CRC errato, scartate"], ["NACK", "non esiste nel Wi-Fi"], ["B", "attende l'ACK, non arriva, ritrasmette dopo un backoff", true], ["Spreco", "tutta la durata delle trame dati"]]),
      text: "A trasmette all'AP; B, che non sente A, trova il canale libero e trasmette anche lui. All'**AP** i due segnali si sovrappongono: la trama arriva **errata** e viene scartata.|Nessuno lo dice ai trasmettitori: nel Wi-Fi **non esiste il NACK**. Ognuno **attende l'ACK**, che non arriva; scaduto il tempo, ritrasmette dopo un **backoff** casuale.|Lo spreco è grande: si perde **tutta la durata delle trame dati**. Per ridurlo si usa l'handshake **RTS/CTS**." },
    { at: "A", sl: "RTS", title: "RTS: A chiede il canale con una trama corta", pkt: RTS, add: ["802.11"],
      moves: [{ p: ["A", "AP"], c: "ctl" }], fr: FR("A", "AP", "ctl", "0,000", "802.11", "RTS A → AP, Duration = CTS + dati + ACK"),
      pn: { hid: 1, tl: base.concat([["A", 8, 8, "RTS", "ctl"]]), lines: ["RTS = Request To Send: trama corta", "Contiene la durata di tutto lo scambio", "B non la sente: è nascosto ad A"] },
      tb: tab("RTS (Request To Send)", [["Da chi", "A, prima dei dati"], ["Dimensione", "corta: se collide si spreca poco"], ["Duration", "tempo per CTS + dati + ACK", true], ["Chi la sente", "AP (e chi è vicino ad A), non B"]]),
      text: "Con **DCF con handshaking**, prima dei dati A manda una **RTS** (Request To Send): una trama **corta** che chiede all'AP il permesso di trasmettere e contiene nel campo **Duration** il tempo necessario per tutto lo scambio.|Le stazioni vicine ad A che la sentono si mettono da parte. Ma **B non la sente**: per lui A è nascosto. Serve qualcosa che arrivi anche a B." },
    { at: "AP", sl: "CTS → NAV in B", title: "CTS: l'AP risponde e anche B lo sente", pkt: CTS, add: ["802.11"],
      moves: [{ p: ["AP", "A"], c: "ctl" }, { p: ["AP", "B"], c: "ctl" }], fr: FR("AP", "A", "ctl", "0,002", "802.11", "CTS AP → A, sentita anche da B (NAV)", ["A", "B"]),
      pn: { tl: hs, lines: ["CTS = Clear To Send: la sentono tutti i vicini", "B legge la Duration e imposta il NAV: sta zitto", "Il nascosto ora sa che il canale è occupato"] },
      tb: [{ id: "nav", t: "NAV (Network Allocation Vector) di B", r: [["Canale", "occupato per la durata nella CTS", true], ["Comportamento", "B non trasmette fino alla fine del NAV"]] }, { id: "t", t: "Effetto di RTS/CTS", r: [["Collisioni sulle trame dati", "molto meno probabili", true], ["Terminale nascosto", "zittito dalla CTS, non trasmette insieme"]] }],
      text: "L'AP risponde con una **CTS** (Clear To Send). La CTS parte dall'AP, quindi la sentono **tutti i suoi vicini, B compreso**.|B legge il campo Duration e imposta il **NAV** (Network Allocation Vector): un timer che dice «canale occupato, non trasmettere» fino alla fine dello scambio. È un carrier sense **virtuale**.|Così il terminale nascosto **non trasmette insieme** ad A, e la probabilità di collisione **sui pacchetti dati** si riduce molto." },
    { at: "AP", sl: "dati protetti", title: "I dati di A viaggiano mentre B è zitto", pkt: DATA("tempo per l'ACK"),
      moves: [{ p: ["A", "AP"], c: "data" }], fr: FR("A", "AP", "data", "0,004", "802.11", "Dati A → AP, B in NAV"),
      pn: { tl: hs.concat([["A", 30, 42, "DATI", "data"]]), lines: ["B è in NAV per tutta la durata dei dati", "Le trame dati lunghe non collidono più con B"] },
      tb: tab("Durante i dati", [["A", "trasmette i dati"], ["B", "in NAV: aspetta", true], ["AP", "riceve e controlla il CRC"]]),
      text: "Dopo un SIFS A trasmette i **dati**. B è ancora nel suo **NAV** e non trasmette: la trama lunga arriva all'AP senza collisioni.|Ecco il guadagno: le collisioni, se capitano, capitano sulle trame **corte** (RTS), non su quelle **lunghe** dei dati." },
    { at: "A", sl: "ACK comunque", title: "L'ACK serve lo stesso, anche dopo RTS/CTS", pkt: ACK, add: ["802.11"],
      moves: [{ p: ["AP", "A"], c: "ack" }, { p: ["AP", "B"], c: "ack" }], fr: FR("AP", "A", "ack", "0,007", "802.11", "ACK AP → A dopo un SIFS", ["A", "B"]),
      pn: { tl: hs.concat([["A", 30, 42, "DATI", "data"], ["AP", 75, 8, "ACK", "ack"]]), lines: ["La prenotazione non garantisce l'arrivo:", "rumore, interferenze, errori di bit", "ACK obbligatorio per ogni unicast corretta"] },
      tb: tab("ACK dopo RTS/CTS", [["Serve?", "sì: la trama si può perdere anche col canale prenotato", true], ["Quando", "dopo un SIFS, non dopo il NAV"], ["Chi", "il ricevitore, che sia AP o stazione"], ["Fine del NAV", "subito dopo l'ACK: il canale torna libero"]]),
      text: "Dopo un **SIFS** l'AP manda l'**ACK**. Anche se il canale era prenotato con RTS/CTS, l'ACK è **obbligatorio**: la trama può comunque arrivare rovinata da rumore o interferenze, e A deve saperlo.|L'ACK parte dopo un **SIFS**, non dopo il NAV (il NAV è il timer degli **altri**). E lo manda **chiunque** riceva una trama unicast corretta, non solo l'access point.|Finito l'ACK finisce anche il NAV di B: il canale torna libero per tutti." },
    { at: "AP", sl: "collisione sugli RTS", title: "RTS/CTS riduce le collisioni, non le elimina", pkt: RTS,
      moves: [{ p: ["A", "AP"], c: "ctl", drop: 1 }, { p: ["B", "AP"], c: "ctl", drop: 1 }], fr: FR("A", "AP", "ctl", "0,200", "802.11", "RTS di A e di B insieme: collisione, nessuna CTS", ["AP"]),
      pn: { hid: 1, tl: base.concat([["B", 0, 10, "DIFS", "wait"], ["A", 8, 8, "RTS", "ctl"], ["B", 10, 8, "RTS", "ctl"], ["AP", 10, 6, "✕", "col"], ["A", 20, 20, "backoff", "wait"], ["B", 22, 34, "backoff", "wait"], ["A", 42, 8, "RTS", "ctl"]]),
        lines: ["Gli RTS possono ancora collidere tra loro", "Ma sono corti: si spreca poco tempo", "Collisioni ridotte, non eliminate"] },
      tb: tab("RTS/CTS: cosa fa e cosa no", [["Elimina le collisioni", "NO: gli RTS possono collidere", true], ["Riduce la probabilità di collisione", "sì, soprattutto sulle trame dati", true], ["Carrier sense da solo", "non evita le collisioni col nascosto"], ["Due trasmissioni insieme", "è proprio ciò che RTS/CTS impedisce"]]),
      text: "A e B, che non si sentono, mandano la loro **RTS** quasi insieme: le due RTS **collidono** all'AP, che non risponde con nessuna CTS. Entrambi aspettano, poi riprovano dopo un **backoff** casuale diverso.|Quindi RTS/CTS **non elimina** le collisioni: le **riduce**, e soprattutto le sposta sulle RTS, che sono corte e costano poco. Né il carrier sense né RTS/CTS evitano **completamente** le collisioni.|E RTS/CTS non serve a far trasmettere due terminali insieme: serve a **impedirlo**." }
  ];
  return { id: "wifi", title: "Wi-Fi: ACK, terminale nascosto e RTS/CTS", tag: "T5 · Wi-Fi", sub: "ACK obbligatorio, terminale nascosto e collisione senza NACK, handshake RTS/CTS con NAV, ACK anche col canale prenotato, collisioni ridotte ma non eliminate.",
    nodes, links, steps, lanes: ["A", "AP", "B"], topo: true, panel: st => wifiPanel(st.pn), sniff: [{ id: "B", label: "B", test: fr => (fr.seen || []).includes("B") }, { id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
