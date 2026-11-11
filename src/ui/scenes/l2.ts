import type { PanelData, SceneDef, Step, StepTable, Header, Frame } from "./types";
import { $, esc } from "../dom";

/* ===== Scena 11 · Protocolli di linea: PPP, LAPB, Frame Relay, LLC (fase 4, blocco 6) ===== */
export function l2Panel(pn: PanelData | undefined) {
  if (!pn) return "";
  if (pn.k === "stuff") pn = stuffPn(STF.d, false);
  const ST: Record<string, string[]> = { flag: ["#3d2a10", "#ffb454"], esc: ["#3a1530", "#ff8fb1"], del: ["#3a1530", "#ff8fb1"], hl: ["#173f30", "#4fe0a8"], hdr: ["#102748", "#62a8ff"], mac: ["#2a1f45", "#c792ea"], def: ["#0e1730", "#2a3e6e"] };
  const T = (x: number, y: number, t: unknown, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${esc(t)}</text>`;
  let s = "", y = 112;
  for (const r of (pn.rows || []) as StuffRow[]) {
    if (r.lab) { s += T(8, y, r.lab, "fill:var(--st-mut)"); y += 6; }
    const ws = r.c.map(c => c.w || Math.max(22, String(c.t).length * 6.3 + 10)), sum = ws.reduce((a, b) => a + b, 0), k = Math.min(1, 344 / sum);
    let x = 8 + (344 - sum * k) / 2; const hasU = r.c.some(c => c.u);
    r.c.forEach((c, j) => { const w = ws[j] * k, [bg, fg] = ST[c.s || "def"];
      s += `<g${c.s === "del" ? ` opacity=".6"` : ""}><rect x="${x + 1}" y="${y}" width="${w - 2}" height="24" rx="4" fill="${bg}" stroke="${fg}"/>` +
        T(x + w / 2, y + 15.5, c.t, `font-family:var(--mono);font-weight:700;fill:${c.s && c.s !== "def" ? fg : "var(--st-ink)"}`, "middle") +
        (c.s === "del" ? `<line x1="${x + 4}" y1="${y + 20}" x2="${x + w - 4}" y2="${y + 4}" stroke="${fg}" stroke-width="1.6"/>` : "") +
        (c.u ? T(x + w / 2, y + 35, c.u, `font-size:8.5px;fill:${c.s && c.s !== "def" ? fg : "var(--st-mut)"}`, "middle") : "") + `</g>`;
      x += w; });
    y += 24 + (hasU ? 12 : 0) + 16;
  }
  const n = (pn.lines || []).length; y = Math.max(y + 2, 300 - n * 15);
  (pn.lines || []).forEach((l: unknown, j: number) => s += T(10, y + j * 15, l, j === n - 1 ? "fill:#4fe0a8;font-weight:700" : "fill:var(--st-ink)"));
  return s;
}
export const STF = { d: "45 7E 12 7D 33" };
export function stuffParse(str: string) {
  const p = String(str).trim().split(/[\s,;]+/).filter(Boolean);
  if (!p.length) return { err: "Scrivi almeno un byte, per esempio 45 7E 12." };
  if (p.length > 8) return { err: "Al massimo 8 byte, così la trama sta nel disegno." };
  if (!p.every(b => /^[0-9a-f]{1,2}$/i.test(b))) return { err: "Usa byte esadecimali da 00 a FF separati da spazi, per esempio 45 7E 12." };
  return { b: p.map(b => b.toUpperCase().padStart(2, "0")) };
}
/** A byte cell of the stuffing drawing: text, style key, label under it, fixed width. */
export interface StuffCell { t: string; s?: string; u?: string; w?: number }
export interface StuffRow { lab?: string; c: StuffCell[] }
export function stuffLine(bytes: string[]) { const o: { t: string; s: string; u?: string; }[] = []; bytes.forEach((b: string) => { if (b === "7E" || b === "7D") o.push({ t: "7D", s: "esc", u: "esc" }); o.push({ t: b, s: b === "7E" || b === "7D" ? "hl" : "def" }); }); return o; }
export function stuffPn(str: string, rx: boolean) {
  const r = stuffParse(str); if (r.err) return { lines: [r.err] };
  const line = stuffLine(r.b || []), F = (u: string) => ({ t: "7E", s: "flag", u });
  if (!rx) return { rows: [{ lab: "Dati da spedire (dal livello 3)", c: (r.b || []).map(b => ({ t: b, s: b === "7E" || b === "7D" ? "hl" : "def" })) },
    { lab: "Sulla linea: flag, dati con gli escape, flag", c: [F("inizio"), ...line, F("fine")] }],
    lines: [`Escape inseriti: ${line.filter(c => c.s === "esc").length}`, "Ora 7E compare solo come flag, all'inizio e alla fine"] };
  return { rows: [{ lab: "Arriva dalla linea", c: [F("inizio"), ...line.map(c => c.s === "esc" ? { t: "7D", s: "del", u: "tolto" } : c), F("fine")] },
    { lab: "Il ricevitore consegna al livello 3", c: (r.b || []).map(b => ({ t: b, s: b === "7E" || b === "7D" ? "hl" : "def" })) }],
    lines: ["Un 7E senza escape davanti è un flag: inizio o fine", "Un 7D è un escape: si toglie, il byte dopo è un dato", "Il ricevitore ritrova i dati identici a quelli spediti"] };
}
export const STUFFCALC = {
  html: () => `<div class="ipcalc"><label style="grid-column:1 / -1">Prova tu: byte dei dati (esadecimale)<input id="sfIn" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(STF.d)}"></label><div class="icout" id="sfOut">${stuffOut()}</div></div>`,
  bind() { $("sfIn").oninput = () => { STF.d = $<HTMLInputElement>("sfIn").value; $("sfOut").innerHTML = stuffOut(); if ($("scWin")) $("scWin").innerHTML = l2Panel({ k: "stuff" }); }; }
};
export function stuffOut() {
  const r = stuffParse(STF.d); if (r.err) return `<div class="icerr">${esc(r.err)}</div>`;
  const line = ["7E", ...stuffLine(r.b || []).map(c => c.t), "7E"];
  return `<dl><dt>Sulla linea</dt><dd>${line.join(" ")}</dd><dt>Byte aggiunti</dt><dd>${line.length - (r.b || []).length - 2} escape + 2 flag</dd><dt>Il ricevitore ricava</dt><dd>${(r.b || []).join(" ")}</dd></dl>`;
}
export const l2: SceneDef = (() => {
  const nodes = [{ id: "A", name: "A", sub: "utente", x: 36, y: 48, icon: "pc" }, { id: "N1", name: "N1", sub: "nodo", x: 132, y: 48, icon: "router" },
    { id: "N2", name: "N2", sub: "nodo", x: 228, y: 48, icon: "router" }, { id: "B", name: "B", sub: "utente", x: 324, y: 48, icon: "server" }];
  const links = [["A", "N1"], ["N1", "N2"], ["N2", "B"]].map(([a, b]) => ({ id: a + "-" + b, a, b }));
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const FR = (from: string, to: string, c: string, t: string, proto: string, info: string): Frame => ({ from, to, c, t, src: from, dst: to, proto, info });
  const FL = { k: "Flag", L: 1, b: 4, name: "Flag", sum: "delimitatore: segna inizio e fine della trama", f: [["v", "Valore", "01111110 (7E in esadecimale)"]] };
  const FCS = (v?: string|undefined, n?: number|undefined): Header => ({ k: "FCS", L: 2, b: 4, tr: 1, name: "FCS (coda)", sum: "CRC su tutta la trama: rileva gli errori", f: [["crc", "Frame Check Sequence", (v || "0x3b9c") + " (CRC a " + (n || "16 o 32") + " bit)"]] });
  const IPD = { k: "IP", L: 3, b: 20, name: "Datagram IP", sum: "il carico: il livello 2 non lo guarda", f: [["d", "Contenuto", "intestazione IP + dati, lunghezza variabile"]] };
  const PPP = { k: "PPP", L: 2, b: 5, name: "Intestazione PPP", sum: "indirizzo fisso, controllo fisso, protocollo trasportato", f: [["addr", "Indirizzo", "11111111 (FF): sempre uguale, non indica nessuno"], ["ctrl", "Controllo", "00000011 (03): trama non numerata, niente N(S) e N(R)"], ["proto", "Protocollo", "0x0021 (dentro c'è IPv4)"]] };
  const pppF = [FL, PPP, IPD, FCS(), FL];
  const lapb = (ctrl: string, cr: string, info?: boolean|undefined) => [FL, { k: "LAPB", L: 2, b: 2, name: "Intestazione LAPB", sum: cr === "c" ? "trama di comando" : "trama di risposta", f: [["addr", "Indirizzo", "01 o 03: dice se la trama è un comando o una risposta"], ["cr", "Comando o risposta", cr === "c" ? "comando" : "risposta"], ["ctrl", "Controllo", ctrl]] }].concat(info ? [IPD] : [], [FCS("0x51e0", 16), FL]);
  const lapf = (dl: number) => [FL, { k: "FR", L: 2, b: 2, name: "Intestazione LAPF (Frame Relay)", sum: `circuito virtuale con DLCI ${dl}`, f: [["dlci", "DLCI (etichetta del circuito virtuale)", String(dl) + ", cambia a ogni nodo"], ["cong", "FECN, BECN", "segnali di congestione"], ["de", "DE", "trama scartabile per prima"]] }, IPD, FCS("0x7a12", 16), FL];
  const MAC = { k: "MAC", L: 2, b: 14, name: "Intestazione 802.3 (MAC)", sum: "indirizzi e lunghezza: livello MAC", f: [["dst", "MAC destinazione", "02:00:00:00:00:0b"], ["src", "MAC sorgente", "02:00:00:00:00:0a"], ["len", "Lunghezza", "dice dove finisce la trama"]] };
  const PRE = { k: "Pre", L: 1, b: 8, name: "Preambolo + SFD", sum: "inizio della trama, messo dal MAC/fisico", f: [["pre", "Preambolo", "7 byte 10101010"], ["sfd", "SFD", "10101011: qui comincia la trama"]] };
  const LLC = (snap: boolean): Header => ({ k: "LLC", L: 2, b: 3, name: "Intestazione LLC (IEEE 802.2)", sum: snap ? "valori fissi che annunciano SNAP" : "solo SAP e controllo: niente flag, niente CRC", f: snap ? [["dsap", "DSAP", "AA (segue SNAP)"], ["ssap", "SSAP", "AA (segue SNAP)"], ["ctrl", "Controllo", "03"]] : [["dsap", "DSAP", "punto di accesso del destinatario (8 bit)"], ["ssap", "SSAP", "punto di accesso del mittente (8 bit)"], ["ctrl", "Controllo", "tipo di trama LLC"]] });
  const SNAP = { k: "SNAP", L: 2, b: 5, name: "Estensione SNAP", sum: "dice quale protocollo c'è sopra, con 16 bit", f: [["oui", "OUI (organizzazione)", "00-00-00"], ["type", "Tipo di protocollo", "0x0800 = IPv4 (lo stesso codice dell'EtherType)"]] };
  const RW = (lab: string, c: StuffCell[], extra?: Partial<StuffRow>): StuffRow => ({ lab, c, ...extra });
  const steps: Step[] = [
    { at: "A", sl: "delimitare", title: "Delimitare le trame: compito del livello 2", pkt: [], sx: "Sul canale ci sono solo bit: nessuna trama ancora riconosciuta.",
      pn: { rows: [RW("Il fisico consegna solo un flusso di bit", [{ t: "…0110101100111010011…", w: 344 }]), RW("Il livello 2 ritrova dove comincia e finisce ogni trama", [{ t: "01111110", s: "flag", u: "inizio" }, { t: "trama 1", s: "hdr" }, { t: "01111110", s: "flag", u: "fine / inizio" }, { t: "trama 2", s: "hdr" }, { t: "01111110", s: "flag", u: "fine" }])],
        lines: ["Delimitazione = trovare inizio e fine di ogni trama", "La fa il livello (o sottolivello) subito sopra il fisico"] },
      tb: tab("Delimitazione delle trame", [["Chi la fa", "il livello 2, o il suo sottolivello che tocca il fisico", true], ["Come", "un flag noto (HDLC, LAPB, PPP) o preambolo e lunghezza (802.3)"], ["Non la fa", "il livello rete, né tutti i livelli"]]),
      text: "Il livello fisico consegna solo **un flusso di bit**: non sa dove finisce un pacchetto e comincia il successivo. Riconoscere **inizio e fine di ogni trama** si chiama **delimitazione**.|È una funzione tipica del **livello 2**, o del suo **sottolivello adiacente al fisico** (nelle LAN è il MAC). Il livello rete non vede il canale, e non tutti i livelli la fanno: sopra il 2 le unità dati arrivano già separate.|In questa scena vediamo come delimitano, controllano e indirizzano quattro protocolli di linea: **PPP, LAPB, Frame Relay (LAPF) e LLC**." },
    { at: "A", sl: "bit stuffing", title: "Il flag 01111110 e il bit stuffing (HDLC, LAPB)", pkt: [], sx: "Esempio sui bit: la trama vera arriva nel passo dopo.",
      pn: { rows: [RW("Dati: sei 1 di fila, sembrerebbero un flag", [{ t: "0 1 1 1 1 1 1 0 1", s: "hl", w: 150 }]), RW("Sulla linea: dopo cinque 1 si inserisce uno 0", [{ t: "01111110", s: "flag", u: "flag" }, { t: "0 1 1 1 1 1", w: 96 }, { t: "0", s: "esc", u: "inserito" }, { t: "1 0 1", w: 60 }, { t: "01111110", s: "flag", u: "flag" }])],
        lines: ["Così nei dati non compaiono mai sei 1 di fila", "Sei 1 di fila = flag: inizio o fine trama"] },
      tb: tab("Bit stuffing (HDLC, LAPB, LAPF)", [["Trasmettitore", "dopo cinque 1 consecutivi nei dati inserisce uno 0", true], ["Ricevitore", "dopo cinque 1 seguiti da uno 0, toglie lo 0"], ["Risultato", "trasparenza: i dati possono contenere qualsiasi sequenza"]]),
      text: "La famiglia **HDLC** (LAPB, LAPF) delimita le trame con il **flag 01111110**: sei 1 tra due 0. Ma se i dati contengono per caso la stessa sequenza, il ricevitore crederebbe che la trama sia finita.|Soluzione: il **bit stuffing**. Il trasmettitore, dopo **cinque 1 di fila** nei dati, inserisce **uno 0**; il ricevitore, dopo cinque 1 seguiti da uno 0, lo **toglie**. Così sei 1 consecutivi compaiono **solo nei flag**.|Questa proprietà si chiama **trasparenza**: il livello 2 trasporta qualsiasi contenuto senza confondersi. PPP ottiene la stessa cosa in un altro modo, a byte (passo 6)." },
    { at: "N1", sl: "trama PPP", title: "La trama PPP: delimitata dal flag come LAPB", pkt: pppF, add: ["Flag", "PPP", "FCS"], br: [[0, 0, "inizio"], [1, 1, "2-PCI"], [2, 2, "2-SDU"], [4, 4, "fine"]],
      moves: [{ p: ["A", "N1"], c: "data" }], fr: FR("A", "N1", "data", "0,000", "PPP", "Trama PPP: flag, FF, 03, 0x0021, datagram IP, FCS, flag"),
      pn: { rows: [RW("La trama PPP, byte per byte", [{ t: "7E", s: "flag", u: "flag" }, { t: "FF", s: "hdr", u: "indirizzo" }, { t: "03", s: "hdr", u: "controllo" }, { t: "0021", s: "hdr", u: "protocollo" }, { t: "datagram IP", w: 110, u: "dati" }, { t: "FCS", s: "mac", u: "CRC" }, { t: "7E", s: "flag", u: "flag" }])],
        lines: ["Collegamento punto-punto: casa → provider (A → N1)", "Stesso flag 01111110 di LAPB per inizio e fine"] },
      tb: tab("PPP (Point-to-Point Protocol)", [["Dove si usa", "collegamenti punto-punto, per esempio l'accesso a Internet da casa"], ["Delimitazione", "flag 01111110 (7E), come LAPB: una sequenza nota di bit", true], ["Rileva errori", "sì, con l'FCS (CRC)"], ["Protocollo", "campo che dice cosa c'è dentro (IP o altro)"]]),
      text: "**PPP** porta i datagram IP su un **collegamento punto-punto**, per esempio dal router di casa al provider. La trama si apre e si chiude con il **flag 01111110** (7E), **come LAPB** (ISDN canale B): è una **sequenza nota di bit** che delimita le unità dati.|Poi vengono indirizzo, controllo, il campo **protocollo** (0x0021 = IPv4) che dice cosa c'è dentro, i dati e l'**FCS** per rilevare gli errori.|Tocca un campo della striscia per vedere i valori. Nei prossimi due passi: perché l'indirizzo è fisso, e cosa succede con un errore." },
    { at: "N1", sl: "niente indirizzi", title: "Punto-punto: l'indirizzo non serve", pkt: pppF, ch: ["PPP.addr"],
      moves: [{ p: ["A", "N1"], c: "data" }], fr: FR("A", "N1", "data", "0,010", "PPP", "Indirizzo FF: c'è un solo destinatario possibile"),
      pn: { rows: [RW("Sul filo A–N1 c'è un solo ricevitore possibile", [{ t: "A", s: "hdr", w: 60 }, { t: "→ un solo filo →", w: 160 }, { t: "N1", s: "hdr", w: 60 }]), RW("Quindi l'indirizzo è sempre lo stesso", [{ t: "7E", s: "flag" }, { t: "FF", s: "hl", u: "sempre FF" }, { t: "03", s: "hdr" }, { t: "0021", s: "hdr" }, { t: "datagram IP", w: 110 }, { t: "FCS", s: "mac" }, { t: "7E", s: "flag" }])],
        lines: ["Nessun MAC sotto, nessun indirizzo da passare su", "Punto-punto → indirizzi non necessari"] },
      tb: tab("Perché PPP non usa indirizzi", [["Motivo", "opera su collegamenti punto-punto: un solo destinatario", true], ["Campo indirizzo", "c'è, ma vale sempre FF"], ["MAC sotto", "non c'è: non è una LAN"], ["Lunghezza della trama", "variabile, non fissa"]]),
      text: "Su un **collegamento punto-punto** ci sono solo due estremi: tutto quello che A trasmette può arrivare **solo** a N1. Non c'è nessuno da scegliere, quindi **non serve un indirizzo** nell'intestazione.|Il campo esiste per compatibilità con HDLC ma vale **sempre 11111111** (FF): non distingue mittenti, destinatari, comandi o risposte.|Trappole: PPP **non** usa indirizzi MAC (sotto non c'è una LAN), **non** passa identità ai livelli superiori, e non c'entra lo spazio nell'intestazione. Le trame PPP hanno **lunghezza variabile**." },
    { at: "N1", sl: "errore: scartata", title: "Trama errata: PPP la scarta, niente Go-Back-N", pkt: pppF, ch: ["FCS.crc"],
      moves: [{ p: ["A", "N1"], c: "data", drop: 1 }], fr: FR("A", "N1", "data", "0,020", "PPP", "FCS errato: trama scartata, nessuna ritrasmissione"),
      pn: { rows: [RW("N1 ricalcola il CRC e non coincide", [{ t: "7E", s: "flag" }, { t: "FF", s: "hdr" }, { t: "03", s: "hl", u: "non numerata" }, { t: "0021", s: "hdr" }, { t: "datagram IP", w: 110 }, { t: "FCS ✕", s: "esc", u: "errato" }, { t: "7E", s: "flag" }])],
        lines: ["Controllo 03: nessun numero di sequenza, nessun ACK", "Rileva l'errore e scarta: il recupero, se serve, lo fa TCP"] },
      tb: tab("PPP e gli errori", [["Rilevazione", "sì, con l'FCS", true], ["Recupero (ARQ)", "no: niente finestra, niente Go-Back-N"], ["Trama errata", "scartata in silenzio"], ["Chi recupera", "i livelli superiori (per esempio TCP)"]]),
      text: "Sulla linea un disturbo cambia qualche bit. N1 ricalcola il CRC, non coincide con l'**FCS**: la trama è **scartata**.|PPP **rileva** gli errori ma **non li recupera**: il campo controllo vale sempre 03 (trama non numerata), quindi non ci sono numeri di sequenza, ACK o finestre. **Niente Go-Back-N**: se serve, ritrasmette TCP da estremo a estremo.|È una differenza importante con **LAPB**, che invece numera le trame e fa ARQ (passi 8–10)." },
    { at: "A", sl: "byte stuffing: invio", title: "Byte stuffing: il trasmettitore aggiunge gli escape", pkt: [FL, PPP, { k: "IP", L: 3, b: 20, name: "Datagram IP con byte speciali", sum: "dentro ci sono byte uguali a 7E e a 7D", f: [["d", "Dati", "45 7E 12 7D 33"], ["l", "Sulla linea", "45 7D 7E 12 7D 7D 33"]] }, FCS(), FL], ch: ["IP.l"],
      moves: [{ p: ["A", "N1"], c: "data" }], fr: FR("A", "N1", "data", "0,030", "PPP", "Dati con 7E e 7D: escape 7D inserito davanti a ciascuno"),
      pn: { k: "stuff" }, ui: STUFFCALC,
      tb: tab("Byte stuffing (PPP)", [["Flag", "7E = 01111110"], ["Escape", "7D = 01111101", true], ["Trasmettitore", "mette un 7D davanti a ogni 7E e a ogni 7D dei dati", true], ["Scopo", "trasparenza: il flag compare solo all'inizio e alla fine"]]),
      text: "PPP lavora **a byte** (anche su linee asincrone), quindi invece del bit stuffing usa il **byte stuffing**. Se nei dati c'è un byte uguale al **flag 7E**, il trasmettitore ci mette davanti un **byte di escape 7D**. Anche un 7D dei dati riceve il suo escape, altrimenti sarebbe ambiguo.|Così PPP **garantisce la trasparenza**: i dati possono contenere qualsiasi byte, e il ricevitore riconosce correttamente **inizio e fine** della trama.|Nota: nel PPP reale il byte dopo l'escape viene anche modificato (7E diventa 5E), ma l'idea d'esame è questa: escape davanti, il ricevitore lo toglie. Prova qui sotto con byte tuoi." },
    { at: "N1", sl: "byte stuffing: ricezione", title: "Byte stuffing: il ricevitore toglie gli escape", pkt: [], sx: "Lettura dentro N1, byte per byte: nessun pacchetto nuovo.",
      pn: stuffPn("45 7E 12 7D 33", true),
      tb: tab("Il ricevitore, byte per byte", [["7E senza escape", "è un flag: inizio o fine trama"], ["7D", "è un escape: lo scarta", true], ["Byte dopo un 7D", "lo tiene come dato normale, anche se è 7E o 7D", true], ["Risultato", "dati identici a quelli spediti"]]),
      text: "N1 legge la linea byte per byte. Un **7E** trovato da solo è un **flag**: segna inizio o fine della trama. Un **7D** è un **escape**: N1 lo **scarta** e tiene il byte che segue **come dato**, anche se vale 7E o 7D.|Quindi il ricevitore **scarta il byte di escape che precede il delimitatore**. Non scarta i 7E dei dati (sono dati veri), non scarta il delimitatore, e non scarta ogni 7D: un 7D preceduto da un altro escape è un dato.|Ecco a cosa serve lo stuffing: a **rilevare correttamente l'inizio e la fine della trama**. Intestazione e dati invece sono separati dal formato fisso della trama, non dallo stuffing." },
    { at: "N1", sl: "LAPB: comandi e risposte", title: "LAPB: trame di informazione, supervisione, comandi e risposte", pkt: lapb("tipo I: N(S) = 2, P/F = 0, N(R) = 5", "c", true), add: ["LAPB"],
      moves: [{ p: ["A", "N1"], c: "data" }], fr: FR("A", "N1", "data", "0,000", "LAPB", "I, N(S)=2, N(R)=5 (comando)"),
      pn: { rows: [RW("Trama LAPB di informazione (I)", [{ t: "7E", s: "flag" }, { t: "ind.", s: "hl", u: "comando/risp." }, { t: "N(S) P/F N(R)", s: "hdr", u: "controllo" }, { t: "dati", w: 90 }, { t: "FCS", s: "mac" }, { t: "7E", s: "flag" }]), RW("Trama di supervisione (S): niente dati", [{ t: "7E", s: "flag" }, { t: "ind.", s: "hl" }, { t: "RR/RNR/REJ P/F N(R)", s: "hdr", u: "controllo" }, { t: "FCS", s: "mac" }, { t: "7E", s: "flag" }])],
        lines: ["I: trasportano dati, sono sempre comandi", "S: solo conferme e controllo di flusso"] },
      tb: tab("Trame LAPB", [["I (informazione)", "dati + N(S), N(R): sempre comandi"], ["S (supervisione)", "RR, RNR, REJ: conferme e flusso, senza dati"], ["U (non numerate)", "apertura e chiusura del collegamento"], ["Indirizzo", "01 o 03: distingue comandi e risposte", true]]),
      text: "**LAPB** (canale B di ISDN, X.25) è della famiglia HDLC: flag 01111110, bit stuffing, FCS. A differenza di PPP **numera le trame** e fa **ARQ** di tipo **Go-Back-N**.|Ci sono trame di **informazione** (I, con i dati e i numeri N(S) e N(R)), di **supervisione** (S: RR, RNR, REJ, senza dati) e **non numerate** (U). Il campo **indirizzo** vale solo 01 o 03 e serve a dire se la trama è un **comando** o una **risposta**, non a scegliere un destinatario (il collegamento è punto-punto).|Secondo la raccolta, distinguere comandi e risposte serve a **distinguere trame di supervisione da trame di informazione**. Attenzione: sapere se è comando o risposta serve anche a leggere il bit P/F come Poll o come Final (passo dopo). Da verificare sulle slide." },
    { at: "N1", sl: "P = 1: sollecito", title: "Il bit P/F: Poll sollecita una risposta", pkt: lapb("tipo S, RR, P = 1, N(R) = 5", "c"), ch: ["LAPB.ctrl"],
      moves: [{ p: ["A", "N1"], c: "ctl" }], fr: FR("A", "N1", "ctl", "0,100", "LAPB", "RR comando con P=1: rispondimi subito"),
      pn: { rows: [RW("A manda un comando con P = 1", [{ t: "7E", s: "flag" }, { t: "comando", s: "hdr" }, { t: "RR", s: "hdr" }, { t: "P = 1", s: "hl", u: "Poll" }, { t: "N(R)=5", s: "hdr" }, { t: "FCS", s: "mac" }, { t: "7E", s: "flag" }])],
        lines: ["P = 1 in un comando: «rispondimi subito»", "Serve a sollecitare una conferma dal ricevitore"] },
      tb: tab("Bit P/F", [["In un comando", "si chiama Poll: P = 1 chiede una risposta subito", true], ["In una risposta", "si chiama Final: F = 1 è la risposta al Poll"], ["Non fa", "conferme implicite, né accelera la trasmissione"]]),
      text: "Nel campo controllo di ogni trama LAPB c'è un bit chiamato **P/F**. In un **comando** si chiama **Poll**: con **P = 1** chi trasmette **sollecita il ricevitore a rispondere subito**, per esempio con una conferma.|È utile quando A ha mandato delle trame e vuole sapere a che punto è N1, senza aspettare il timeout.|Il bit **non conferma** nulla da solo (le conferme sono i numeri N(R)) e **non accelera** la trasmissione: chiede solo una risposta." },
    { at: "A", sl: "F = 1: risposta", title: "…e Final risponde: F = 1 con la conferma", pkt: lapb("tipo S, RR, F = 1, N(R) = 5", "r"), ch: ["LAPB.ctrl", "LAPB.cr"],
      moves: [{ p: ["N1", "A"], c: "ack" }], fr: FR("N1", "A", "ack", "0,112", "LAPB", "RR risposta con F=1, N(R)=5"),
      pn: { rows: [RW("N1 risponde con F = 1", [{ t: "7E", s: "flag" }, { t: "risposta", s: "hdr" }, { t: "RR", s: "hdr" }, { t: "F = 1", s: "hl", u: "Final" }, { t: "N(R)=5", s: "hl", u: "aspetto la 5" }, { t: "FCS", s: "mac" }, { t: "7E", s: "flag" }])],
        lines: ["Stesso bit: nella risposta si legge come Final", "N(R) = 5: conferma tutto fino alla 4 (ARQ Go-Back-N)"] },
      tb: tab("Dopo il Poll", [["Risposta", "RR con F = 1", true], ["N(R) = 5", "ricevute fino alla 4, aspetto la 5"], ["Se mancava qualcosa", "REJ: Go-Back-N, si ritrasmette da lì"]]),
      text: "N1 risponde con una trama di **risposta** con **F = 1** (Final): è la risposta al Poll. Dentro c'è **N(R) = 5**, cioè «ho ricevuto fino alla 4, aspetto la 5», con la convenzione del corso.|Lo **stesso bit** si legge come P o come F a seconda che la trama sia un **comando** o una **risposta**: ecco perché LAPB deve distinguerle.|Se una trama fosse andata persa, N1 risponderebbe con **REJ** e A ritrasmetterebbe da lì in poi: è il **Go-Back-N** di LAPB, che PPP non ha." },
    { at: "N2", sl: "Frame Relay", title: "Frame Relay: trame variabili su circuiti virtuali", pkt: lapf(16), add: ["FR"],
      moves: [{ p: ["A", "N1", "N2", "B"], c: "data" }], fr: FR("A", "B", "data", "0,000", "FR", "Trama su circuito virtuale, DLCI 16 → 22 → 31"),
      pn: { rows: [RW("Trama LAPF (Frame Relay)", [{ t: "7E", s: "flag" }, { t: "DLCI", s: "hl", u: "circuito virtuale" }, { t: "dati di lunghezza variabile", w: 170 }, { t: "FCS", s: "mac" }, { t: "7E", s: "flag" }]), RW("L'etichetta cambia a ogni tratta", [{ t: "A→N1 · 16", s: "hdr", w: 110 }, { t: "N1→N2 · 22", s: "hdr", w: 110 }, { t: "N2→B · 31", s: "hdr", w: 110 }])],
        lines: ["Lunghezza variabile: celle fisse = ATM, non Frame Relay", "Orientato alla connessione: circuiti virtuali"] },
      tb: [{ id: "t", t: "Etichette (DLCI) nei nodi", r: [["N1", "da A con 16 → verso N2 con 22", true], ["N2", "da N1 con 22 → verso B con 31", true]] }],
      text: "**Frame Relay** usa il protocollo **LAPF**, della famiglia HDLC: flag, bit stuffing, FCS. Il campo indirizzo contiene il **DLCI**, l'**etichetta del circuito virtuale**.|È **orientato alla connessione**: prima si stabilisce un **circuito virtuale**, poi tutte le trame seguono la stessa strada, e ogni nodo cambia l'etichetta come nella scena «Circuito, datagram e circuito virtuale».|Le trame hanno **dimensione variabile**: le unità di **dimensione fissa** (celle da 53 byte) sono di **ATM**." },
    { at: "N2", sl: "FR: errore scartato", title: "Frame Relay e IP: cosa cambia davvero", pkt: lapf(22), ch: ["FCS.crc"],
      moves: [{ p: ["A", "N1", "N2"], c: "data", drop: 1 }], fr: FR("A", "N2", "data", "0,010", "FR", "FCS errato in N2: trama scartata, nessun ARQ"),
      pn: { rows: [RW("In N2 l'FCS non torna: la trama si scarta", [{ t: "7E", s: "flag" }, { t: "DLCI 22", s: "hdr" }, { t: "dati", w: 110 }, { t: "FCS ✕", s: "esc", u: "errato" }, { t: "7E", s: "flag" }])],
        lines: ["Né Frame Relay né IP fanno ARQ nei nodi", "Entrambi usano unità di lunghezza variabile", "La differenza vera: circuito virtuale contro datagram"] },
      tb: tab("Frame Relay · Internet IP", [["Connessione", "circuito virtuale · datagram, senza connessione", true], ["Lunghezza unità", "variabile · variabile"], ["ARQ in ogni tratta", "no (scarta) · no (scarta)"], ["Recupero", "agli estremi · agli estremi (TCP)"]]),
      text: "Un errore sulla tratta N1–N2: N2 controlla l'**FCS**, non torna e **scarta** la trama. Frame Relay **non fa ARQ nei nodi**: il recupero, se serve, lo fanno gli estremi. Questo lo rende veloce rispetto a X.25, che ritrasmetteva tratta per tratta con LAPB.|Confrontato con **Internet IP**: anche IP scarta senza ritrasmettere, e anche IP ha unità di **lunghezza variabile**. Quindi queste **non** sono differenze.|La differenza principale è il **modo di trasferimento**: Frame Relay è **orientato alla connessione** (circuiti virtuali), IP è **senza connessione** (datagram)." },
    { at: "N1", sl: "LLC sopra il MAC", title: "LLC (IEEE 802.2): né flag né CRC, ci pensa il MAC", pkt: [PRE, MAC, LLC(false), IPD, FCS("0x8f3a91c2", 32)], add: ["LLC"], br: [[0, 1, "MAC"], [2, 2, "LLC"], [4, 4, "MAC"]],
      moves: [{ p: ["A", "N1"], c: "data" }], fr: FR("A", "N1", "data", "0,000", "LLC", "802.3 + LLC: DSAP, SSAP, controllo"),
      pn: { rows: [RW("Trama 802.3 con LLC (immagina A–N1 come una LAN)", [{ t: "Pre+SFD", s: "mac", u: "inizio (MAC)" }, { t: "dst src lung", s: "mac", u: "MAC" }, { t: "LLC", s: "hl", u: "DSAP SSAP ctrl" }, { t: "dati", w: 80 }, { t: "FCS", s: "mac", u: "CRC (MAC)" }])],
        lines: ["LLC non delimita e non rileva errori", "Usa la delimitazione e il CRC del MAC sotto di lui"] },
      tb: tab("Chi fa cosa in una LAN", [["Delimitazione", "MAC: preambolo, SFD, lunghezza"], ["Rilevazione errori", "MAC: FCS (CRC) di 802.3 / Ethernet"], ["LLC (802.2)", "solo SAP e controllo: niente flag, niente CRC", true], ["PPP, LAPB, LAPF", "hanno flag e FCS propri"]]),
      text: "Nelle LAN il livello 2 è diviso in due: il **MAC** (802.3, Ethernet) sotto e l'**LLC** (IEEE **802.2**) sopra. La trama la delimita il **MAC** (preambolo, SFD, campo lunghezza) e gli errori li rileva il **MAC** con l'**FCS**.|L'intestazione **LLC** ha solo tre campi: **DSAP**, **SSAP** (che indicano il protocollo superiore) e **controllo**. **Niente flag** e **niente CRC**: LLC si appoggia al MAC sotto di lui.|Quindi tra Ethernet, 802.3, PPP e LLC, l'unico **senza** rilevazione d'errore propria è **LLC**." },
    { at: "N1", sl: "LLC SNAP", title: "SNAP: tanti protocolli sopra il livello 2", pkt: [MAC, LLC(true), SNAP, IPD, FCS("0x27d4e05b", 32)], add: ["SNAP"], br: [[1, 2, "LLC SNAP"]],
      moves: [{ p: ["A", "N1"], c: "data" }], fr: FR("A", "N1", "data", "0,010", "SNAP", "LLC AA AA 03, SNAP 00-00-00 0x0800 (IPv4)"),
      pn: { rows: [RW("LLC con estensione SNAP", [{ t: "MAC", s: "mac" }, { t: "AA AA 03", s: "hdr", u: "LLC: «segue SNAP»" }, { t: "00-00-00", s: "hdr", u: "OUI" }, { t: "0800", s: "hl", u: "protocollo: IPv4" }, { t: "dati", w: 70 }, { t: "FCS", s: "mac" }])],
        lines: ["SAP: 8 bit, pochi valori liberi per i protocolli", "SNAP: tipo a 16 bit → tantissimi protocolli insieme"] },
      tb: tab("Formato LLC SNAP", [["Problema", "DSAP e SSAP sono di 8 bit: pochi codici di protocollo"], ["SNAP", "AA AA 03 + OUI + tipo a 16 bit (come l'EtherType)", true], ["Effetto", "coesistenza di moltissimi protocolli sopra il livello 2", true], ["Non fa", "condivisione del mezzo (MAC), rilevazione errori (FCS)"]]),
      text: "I campi **DSAP** e **SSAP** sono di **8 bit**: troppo pochi codici per indicare tutti i protocolli che possono stare sopra il livello 2.|Il formato **SNAP** risolve: LLC mette AA AA 03 («segue SNAP») e poi arrivano l'**OUI** e un **tipo di protocollo a 16 bit**, gli stessi codici dell'EtherType (0x0800 = IPv4). Così può **coesistere un gran numero di protocolli** di livello superiore.|SNAP **non** condivide il mezzo (lo fa il MAC) e **non** rileva errori (lo fa l'FCS del MAC). In Internet su Ethernet si usa di solito l'EtherType diretto." },
    { at: "B", sl: "confronto", title: "Confronto: chi delimita, chi rileva errori, chi fa ARQ", pkt: [], sx: "Riepilogo: nessun pacchetto in questo passo.",
      pn: { rows: [RW("Delimitano le trame da soli", [{ t: "PPP", s: "hl" }, { t: "LAPB", s: "hl" }, { t: "LAPF", s: "hl" }, { t: "LLC ✕", s: "esc", u: "ci pensa il MAC" }]), RW("Rilevano gli errori con un FCS proprio", [{ t: "PPP", s: "hl" }, { t: "LAPB", s: "hl" }, { t: "LAPF", s: "hl" }, { t: "LLC ✕", s: "esc", u: "ci pensa il MAC" }])],
        lines: ["L'eccezione è sempre LLC (IEEE 802.2)"] },
      tb: [{ id: "c", t: "PPP · LAPB · LAPF · LLC", r: [["Delimitazione", "flag 7E · flag · flag · no (MAC)", true], ["Trasparenza", "byte stuffing · bit stuffing · bit stuffing · —"], ["Rileva errori", "FCS · FCS · FCS · no (FCS del MAC)", true], ["ARQ", "no · sì, Go-Back-N · no · —"], ["Indirizzo", "fisso FF · comando/risposta · DLCI · SAP"]] }],
      text: "**PPP, LAPB e LAPF** delimitano le trame con il **flag 01111110** e hanno un **FCS** per rilevare gli errori. PPP garantisce la trasparenza con il **byte stuffing**, LAPB e LAPF con il **bit stuffing**.|**LLC** (IEEE 802.2) è l'eccezione: **non delimita** e **non rileva errori**, perché lo fa il MAC sotto di lui.|Tra i tre con il flag, solo **LAPB** fa **ARQ** (Go-Back-N, con il bit P/F). PPP e Frame Relay scartano le trame errate e lasciano il recupero agli estremi." }
  ];
  return { id: "l2", title: "Protocolli di linea: PPP, LAPB, Frame Relay, LLC", tag: "T5 · data link", sub: "Delimitazione con il flag, bit e byte stuffing, trama PPP senza indirizzi, LAPB con comandi, risposte e P/F, Frame Relay su circuiti virtuali, LLC e SNAP sopra il MAC.",
    nodes, links, steps, lanes: ["A", "N1", "N2", "B"], topo: true, lossy: false, panel: st => l2Panel(st.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
