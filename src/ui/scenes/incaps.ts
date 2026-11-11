import type { SceneDef, Header, Frame } from "./types";
import { HB } from "./kit";

/* ===== Scena 1 · Incapsulamento ===== */
export const incaps: SceneDef = (() => {
  const M = { A: "02:00:00:00:00:0a", R0: "02:00:00:00:00:01", R1: "02:00:00:00:01:01", B: "02:00:00:00:01:50", BC: "ff:ff:ff:ff:ff:ff", Z: "00:00:00:00:00:00" };
  const IA = "192.168.1.10", IR0 = "192.168.1.1", IB = "10.0.0.80";
  const HTTP = { k: "HTTP", L: 7, b: 37, name: "HTTP", sum: "GET / HTTP/1.1", f: [["met", "Riga di richiesta", "GET / HTTP/1.1"], ["host", "Host", "b.example"], ["len", "Lunghezza", "37 byte"]] };
  const TCP = { k: "TCP", L: 4, b: 20, name: "TCP", sum: "porta 50123 → 80, Seq 1001, Ack 5001", f: [["sp", "Porta sorgente", "50123"], ["dp", "Porta destinazione", "80 (server web)"], ["seq", "Sequence number", "1001"], ["ack", "Acknowledgment number", "5001"], ["hlen", "Lunghezza intestazione", "20 byte (variabile: con le opzioni arriva fino a 60)"], ["flags", "Flag", "PSH, ACK"], ["win", "Window (rwnd)", "64240"], ["chk", "Checksum", "0x1c46 (su intestazione e dati)"]] };
  const IP = (ttl: number, chk: string): Header => ({ k: "IP", L: 3, b: 20, name: "IPv4", sum: `${IA} → ${IB}, TTL ${ttl}`, f: [["ver", "Versione", "4"], ["ihl", "Lunghezza intestazione", "20 byte"], ["tot", "Lunghezza totale", "77 byte"], ["id", "Identification", "0x3a1f"], ["frag", "Flag e Fragment offset", "DF, offset 0"], ["ttl", "Time to live (TTL)", String(ttl)], ["proto", "Protocol", "6 (TCP)"], ["chk", "Header checksum", chk + " (solo intestazione)"], ["src", "Indirizzo IP sorgente", IA], ["dst", "Indirizzo IP destinazione", IB]] });
  const ip64 = IP(64, "0xb1e2"), ip63 = IP(63, "0xb2e2");
  const e1 = HB.eth(M.A, M.R0, "0x0800 (IPv4)"), e2 = HB.eth(M.R1, M.B, "0x0800 (IPv4)");
  const f1 = HB.fcs("0x8f3a91c2"), f2 = HB.fcs("0x27d4e05b");
  const PRE = { k: "Pre", L: 1, b: 8, name: "Preambolo + SFD", sum: "8 byte di sincronizzazione prima della trama", f: [["pre", "Preambolo", "7 byte 10101010"], ["sfd", "Start Frame Delimiter (SFD)", "1 byte 10101011"]] };
  const arq = [HB.eth(M.A, M.BC, "0x0806 (ARP)"), HB.arp(1, M.A, IA, M.Z, IR0)];
  const arp = [HB.eth(M.R0, M.A, "0x0806 (ARP)"), HB.arp(2, M.R0, IR0, M.A, IA)];
  return {
    id: "incaps", title: "Incapsulamento", tag: "Livelli 2–7", sub: "Una richiesta web da A a B attraverso un router: chi aggiunge cosa, chi toglie cosa, cosa cambia a ogni salto.",
    stack: true,
    nodes: [
      { id: "A", name: "PC A", short: "A", sub: IA, x: 55, icon: "pc", L: [7, 4, 3, 2, 1] },
      { id: "R", name: "Router R", short: "R", sub: "2 interfacce", x: 180, icon: "router", L: [3, 2, 1] },
      { id: "B", name: "Server B", short: "B", sub: IB, x: 305, icon: "server", L: [7, 4, 3, 2, 1] }],
    lanes: ["A", "R", "B"],
    links: [{ id: "l1", a: "A", b: "R", name: "LAN di A" }, { id: "l2", a: "R", b: "B", name: "LAN di B" }],
    sniff: [{ id: "l1", label: "LAN di A", test: fr => fr.on === "l1" }, { id: "l2", label: "LAN di B", test: fr => fr.on === "l2" }, { id: "all", label: "Tutti", test: () => true }],
    steps: [
      { at: ["A", 7], sl: "+HTTP", title: "L'applicazione crea il messaggio", pkt: [HTTP], add: ["HTTP"],
        text: "Il browser di A vuole la pagina del server B. Il livello applicazione (HTTP) prepara il messaggio **GET**. Questo è la **7-PDU**: tutto quello che HTTP vuole far arrivare al suo pari su B." },
      { at: ["A", 4], sl: "+TCP", title: "TCP aggiunge la sua intestazione", pkt: [TCP, HTTP], add: ["TCP"], br: [[0, 0, "4-PCI"], [1, 1, "4-SDU"]],
        text: "HTTP passa il messaggio a TCP. Per TCP quel messaggio è la **4-SDU**, il carico da trasportare, e TCP non lo guarda. Davanti ci mette la sua intestazione, la **4-PCI**: porte, numeri di sequenza e di ACK, flag, finestra, checksum.|**4-PCI + 4-SDU = 4-PDU**, cioè il segmento TCP. Le porte sono gli indirizzi del livello 4: dicono a quale processo consegnare i dati." },
      { at: ["A", 3], sl: "+IP", title: "IP aggiunge la sua intestazione", pkt: [ip64, TCP, HTTP], add: ["IP"], br: [[0, 0, "3-PCI"], [1, 2, "3-SDU (era la 4-PDU)"]],
        text: "Il segmento TCP scende a IP: la 4-PDU diventa la **3-SDU**. IP aggiunge la **3-PCI** con indirizzi IP, TTL, Protocol (6 = TCP) e un checksum che controlla **solo l'intestazione**. Nessuna porta: quelle stanno nell'intestazione TCP.|A fa l'AND con la maschera e vede che B (10.0.0.80) non è nella sua rete 192.168.1.0/24: il datagram va consegnato al gateway R. Per farlo serve il MAC di R." },
      { wire: "l1", dir: ["A", "R"], sl: "ARP richiesta (broadcast)", title: "Serve il MAC del gateway: richiesta ARP", pkt: arq, add: ["Eth", "ARP"],
        fr: { from: "A", to: "R", c: "arp", bc: 1, on: "l1", t: "0,000", src: M.A, dst: "Broadcast", proto: "ARP", info: `Chi ha ${IR0}? Lo chiede ${IA}` },
        text: "A conosce l'IP del gateway (192.168.1.1) ma non il suo MAC. Manda una richiesta ARP in **broadcast** (MAC destinazione ff:ff:ff:ff:ff:ff): la ricevono tutti gli host della LAN. Il datagram IP intanto aspetta.|Il messaggio ARP sta **direttamente dentro la trama Ethernet** (EtherType 0x0806): niente intestazione IP, niente TCP o UDP." },
      { wire: "l1", dir: ["R", "A"], sl: "ARP risposta", title: "R risponde con il suo MAC", pkt: arp, add: ["Eth", "ARP"],
        fr: { from: "R", to: "A", c: "arp", on: "l1", t: "0,412", src: M.R0, dst: M.A, proto: "ARP", info: `${IR0} è a ${M.R0}` },
        text: "Solo R riconosce il suo IP e risponde in **unicast** ad A. A salva la coppia IP–MAC nella cache ARP: per un po' non dovrà più chiederla." },
      { at: ["A", 2], sl: "+Ethernet", title: "Ethernet chiude la busta", pkt: [e1, ip64, TCP, HTTP, f1], add: ["Eth", "FCS"], br: [[0, 0, "2-PCI"], [1, 3, "2-SDU (era la 3-PDU)"], [4, 4, "coda"]],
        text: "Il datagram IP diventa la **2-SDU**. Ethernet aggiunge davanti l'intestazione con il **MAC di R come destinazione** (il prossimo salto, non B) e dietro l'**FCS**, il CRC che controlla tutta la trama. Il risultato è la 2-PDU, la trama.|EtherType 0x0800 dice al ricevitore che dentro c'è un datagram IPv4." },
      { wire: "l1", dir: ["A", "R"], sl: "preambolo + trama", title: "Il livello fisico trasmette i bit", pkt: [PRE, e1, ip64, TCP, HTTP, f1], add: ["Pre"],
        fr: { from: "A", to: "R", c: "http", on: "l1", t: "0,530", src: IA, dst: IB, proto: "HTTP", info: "GET / HTTP/1.1", mac: [M.A, M.R0] },
        text: "Il livello fisico trasforma la trama in segnali sul mezzo. Davanti alla trama manda il **preambolo**: 7 byte 10101010, poi lo **SFD** 10101011 che segna l'inizio vero della trama.|Il preambolo non contiene indirizzi né controlli: è un'alternanza di 1 e 0 che serve ai **ricevitori e ai ripetitori** per **sincronizzare il proprio orologio** (clock) con quello del trasmettitore prima che arrivino i dati. Gli errori li rileva l'FCS, il contenuto lo indica l'EtherType, il processo la porta.|Uno sniffer su questo link vede **MAC A → MAC R** ma **IP A → IP B**: i MAC indicano il salto, gli IP gli estremi. Il preambolo non lo mostra: la scheda lo usa e lo scarta." },
      { at: ["R", 2], sl: "−Ethernet", title: "R controlla e toglie la busta Ethernet", pkt: [ip64, TCP, HTTP], rm: ["Eth", "FCS"],
        text: "R ricalcola il CRC: se non coincide con l'FCS, scarta la trama in silenzio. Qui è tutto corretto e il MAC di destinazione è il suo, quindi toglie intestazione e coda Ethernet e passa il contenuto a IP (EtherType 0x0800)." },
      { at: ["R", 3], sl: "TTL 64→63", title: "R instrada il datagram", pkt: [ip63, TCP, HTTP], ch: ["IP.ttl", "IP.chk"],
        text: "R legge solo l'intestazione IP. La destinazione 10.0.0.80 sta sulla rete della sua seconda interfaccia. Prima di inoltrare **decrementa il TTL** (64 → 63) e quindi deve **ricalcolare l'header checksum**. Gli indirizzi IP non cambiano.|R non apre il segmento TCP: le porte per lui non esistono, la sua pila si ferma al livello 3." },
      { at: ["R", 2], sl: "+Ethernet nuova", title: "Nuova busta Ethernet per la LAN di B", pkt: [e2, ip63, TCP, HTTP, f2], add: ["Eth", "FCS"], br: [[0, 0, "2-PCI"], [1, 3, "2-SDU"], [4, 4, "coda"]],
        text: "Sulla nuova LAN serve una trama nuova: **MAC sorgente** = la seconda interfaccia di R, **MAC destinazione** = B (R lo ha già nella cache ARP). Anche l'FCS è nuovo, perché la trama è cambiata." },
      { wire: "l2", dir: ["R", "B"], sl: "preambolo + trama", title: "I bit viaggiano verso B", pkt: [PRE, e2, ip63, TCP, HTTP, f2], add: ["Pre"],
        fr: { from: "R", to: "B", c: "http", on: "l2", t: "0,610", src: IA, dst: IB, proto: "HTTP", info: "GET / HTTP/1.1", mac: [M.R1, M.B] },
        text: "Uno sniffer su questo link vede **MAC diversi** da prima (R → B) ma **gli stessi IP** (A → B) e un TTL più basso di 1.|Regola d'esame: gli IP restano dall'inizio alla fine, i MAC cambiano a ogni salto." },
      { at: ["B", 2], sl: "−Ethernet", title: "B toglie la busta Ethernet", pkt: [ip63, TCP, HTTP], rm: ["Eth", "FCS"],
        text: "B controlla l'FCS e vede che il MAC di destinazione è il suo. Toglie intestazione e coda e, visto EtherType 0x0800, passa il datagram a IP." },
      { at: ["B", 3], sl: "−IP", title: "B toglie l'intestazione IP", pkt: [TCP, HTTP], rm: ["IP"],
        text: "L'IP di destinazione è il suo: il datagram è arrivato. Il campo **Protocol = 6** dice a chi consegnare il contenuto: a TCP." },
      { at: ["B", 4], sl: "−TCP → porta 80", title: "B toglie l'intestazione TCP", pkt: [HTTP], rm: ["TCP"],
        text: "TCP controlla il checksum, che copre intestazione **e dati**, e manda l'ACK ad A (non mostrato). Poi usa la **porta di destinazione 80** per consegnare i dati al processo giusto: il server web." },
      { at: ["B", 7], sl: "HTTP letto", title: "Il server legge la richiesta", pkt: [HTTP],
        text: "Al server arriva esattamente il messaggio creato da A. Ogni livello ha tolto solo la busta che aveva messo il suo pari dall'altra parte: ogni (N)-PCI parla con l'entità (N) pari e contiene indirizzi di livello N (porte, IP, MAC).|Il router ha lavorato solo fino al livello 3; i livelli 4 e 7 dialogano direttamente da estremo a estremo." }
    ]
  };
})();
